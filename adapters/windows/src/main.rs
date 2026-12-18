use serde::{Deserialize, Serialize};
use std::{env, io::{self, Read}};

#[derive(Debug, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
enum Operation {
    #[serde(rename = "pointer.move")]
    PointerMove { x: i32, y: i32 },
    #[serde(rename = "pointer.click")]
    PointerClick { x: i32, y: i32, #[serde(default = "left_button")] button: String, #[serde(default = "one")] clicks: u8 },
    #[serde(rename = "keyboard.type")]
    KeyboardType { text: String },
    #[serde(rename = "keyboard.press")]
    KeyboardPress { key: String, #[serde(default)] modifiers: Vec<String> },
    #[serde(rename = "window.list")]
    WindowList,
    #[serde(rename = "window.focus")]
    WindowFocus { #[serde(rename = "windowId")] window_id: isize },
}

fn left_button() -> String { "left".into() }
fn one() -> u8 { 1 }

#[derive(Serialize)]
struct Response<T> { ok: bool, data: Option<T>, error: Option<String> }

#[derive(Serialize)]
struct WindowInfo { handle: isize, title: String, visible: bool }

fn success<T: Serialize>(data: T) -> String {
    serde_json::to_string(&Response { ok: true, data: Some(data), error: None }).unwrap()
}
fn failure(message: impl Into<String>) -> String {
    serde_json::to_string(&Response::<serde_json::Value> { ok: false, data: None, error: Some(message.into()) }).unwrap()
}

#[cfg(windows)]
mod native {
    use super::*;
    use std::mem::size_of;
    use windows_sys::Win32::{
        Foundation::{BOOL, HWND, LPARAM},
        UI::{
            Input::KeyboardAndMouse::{
                SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, INPUT_MOUSE, KEYBDINPUT, KEYEVENTF_KEYUP,
                KEYEVENTF_UNICODE, MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP, MOUSEEVENTF_MIDDLEDOWN,
                MOUSEEVENTF_MIDDLEUP, MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP, MOUSEINPUT, VIRTUAL_KEY,
            },
            WindowsAndMessaging::{
                EnumWindows, GetWindowTextW, IsWindowVisible, SetForegroundWindow, SetCursorPos,
            },
        },
    };

    unsafe extern "system" fn collect_window(hwnd: HWND, output: LPARAM) -> BOOL {
        let windows = &mut *(output as *mut Vec<WindowInfo>);
        let visible = IsWindowVisible(hwnd) != 0;
        let mut buffer = [0u16; 512];
        let len = GetWindowTextW(hwnd, buffer.as_mut_ptr(), buffer.len() as i32);
        if len > 0 {
            let title = String::from_utf16_lossy(&buffer[..len as usize]);
            windows.push(WindowInfo { handle: hwnd as isize, title, visible });
        }
        1
    }

    fn send_mouse(flags: u32) -> Result<(), String> {
        unsafe {
            let input = INPUT { r#type: INPUT_MOUSE, Anonymous: INPUT_0 { mi: MOUSEINPUT {
                dx: 0, dy: 0, mouseData: 0, dwFlags: flags, time: 0, dwExtraInfo: 0
            }}};
            if SendInput(1, &input, size_of::<INPUT>() as i32) != 1 {
                return Err("Windows SendInput rejected the mouse event".into());
            }
        }
        Ok(())
    }

    fn send_unicode(text: &str) -> Result<(), String> {
        for unit in text.encode_utf16() {
            unsafe {
                let down = INPUT { r#type: INPUT_KEYBOARD, Anonymous: INPUT_0 { ki: KEYBDINPUT {
                    wVk: 0 as VIRTUAL_KEY, wScan: unit, dwFlags: KEYEVENTF_UNICODE, time: 0, dwExtraInfo: 0
                }}};
                let up = INPUT { r#type: INPUT_KEYBOARD, Anonymous: INPUT_0 { ki: KEYBDINPUT {
                    wVk: 0 as VIRTUAL_KEY, wScan: unit, dwFlags: KEYEVENTF_UNICODE | KEYEVENTF_KEYUP, time: 0, dwExtraInfo: 0
                }}};
                if SendInput(1, &down, size_of::<INPUT>() as i32) != 1 ||
                   SendInput(1, &up, size_of::<INPUT>() as i32) != 1 {
                    return Err("Windows SendInput rejected Unicode text".into());
                }
            }
        }
        Ok(())
    }

    fn key_code(key: &str) -> Option<u16> {
        match key.to_ascii_uppercase().as_str() {
            "ENTER" => Some(0x0D), "TAB" => Some(0x09), "ESC" | "ESCAPE" => Some(0x1B),
            "SPACE" => Some(0x20), "BACKSPACE" => Some(0x08), "DELETE" => Some(0x2E),
            "UP" => Some(0x26), "DOWN" => Some(0x28), "LEFT" => Some(0x25), "RIGHT" => Some(0x27),
            "HOME" => Some(0x24), "END" => Some(0x23), "PAGEUP" => Some(0x21), "PAGEDOWN" => Some(0x22),
            "CTRL" | "CONTROL" => Some(0x11), "ALT" => Some(0x12), "SHIFT" => Some(0x10), "META" | "WIN" => Some(0x5B),
            value if value.len() == 1 => value.as_bytes().first().map(|b| *b as u16),
            value if value.starts_with('F') => value[1..].parse::<u16>().ok().filter(|n| (1..=12).contains(n)).map(|n| 0x70 + n - 1),
            _ => None
        }
    }

    fn key_event(code: u16, key_up: bool) -> Result<(), String> {
        unsafe {
            let input = INPUT { r#type: INPUT_KEYBOARD, Anonymous: INPUT_0 { ki: KEYBDINPUT {
                wVk: code, wScan: 0, dwFlags: if key_up { KEYEVENTF_KEYUP } else { 0 },
                time: 0, dwExtraInfo: 0
            }}};
            if SendInput(1, &input, size_of::<INPUT>() as i32) != 1 {
                return Err("Windows SendInput rejected the key event".into());
            }
        }
        Ok(())
    }

    pub fn execute(op: Operation) -> Result<serde_json::Value, String> {
        match op {
            Operation::PointerMove { x, y } => {
                unsafe { if SetCursorPos(x, y) == 0 { return Err("SetCursorPos failed".into()); } }
                Ok(serde_json::json!({"x":x,"y":y}))
            }
            Operation::PointerClick { x, y, button, clicks } => {
                unsafe { if SetCursorPos(x, y) == 0 { return Err("SetCursorPos failed".into()); } }
                let (down, up) = match button.as_str() {
                    "left" => (MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP),
                    "right" => (MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP),
                    "middle" => (MOUSEEVENTF_MIDDLEDOWN, MOUSEEVENTF_MIDDLEUP),
                    _ => return Err("button must be left, right, or middle".into())
                };
                for _ in 0..clicks.clamp(1, 2) { send_mouse(down)?; send_mouse(up)?; }
                Ok(serde_json::json!({"x":x,"y":y,"button":button,"clicks":clicks.clamp(1,2)}))
            }
            Operation::KeyboardType { text } => {
                if text.chars().count() > 4000 { return Err("Text exceeds 4000 characters".into()); }
                send_unicode(&text)?;
                Ok(serde_json::json!({"characters":text.chars().count()}))
            }
            Operation::KeyboardPress { key, modifiers } => {
                let mut pressed = Vec::new();
                for modifier in modifiers {
                    let code = key_code(&modifier).ok_or_else(|| format!("Unsupported modifier: {modifier}"))?;
                    key_event(code, false)?;
                    pressed.push(code);
                }
                let code = key_code(&key).ok_or_else(|| format!("Unsupported key: {key}"))?;
                key_event(code, false)?;
                key_event(code, true)?;
                for code in pressed.into_iter().rev() { key_event(code, true)?; }
                Ok(serde_json::json!({"key":key}))
            }
            Operation::WindowList => {
                let mut windows: Vec<WindowInfo> = Vec::new();
                unsafe { EnumWindows(Some(collect_window), &mut windows as *mut _ as LPARAM); }
                Ok(serde_json::to_value(windows).unwrap())
            }
            Operation::WindowFocus { window_id } => {
                unsafe {
                    if SetForegroundWindow(window_id as HWND) == 0 {
                        return Err("Windows refused to foreground the requested window".into());
                    }
                }
                Ok(serde_json::json!({"handle":window_id,"focused":true}))
            }
        }
    }
}

#[cfg(windows)]
fn main() {
    let args: Vec<String> = env::args().collect();
    if args.get(1).map(String::as_str) == Some("--info") {
        println!("{}", success(serde_json::json!({
            "id":"air-windows-native","platform":"windows","version":env!("CARGO_PKG_VERSION"),
            "capabilities":["pointer.move","pointer.click","keyboard.type","keyboard.press","window.list","window.focus"],
            "liveControlEnabled": env::var("AIR_ENABLE_LIVE_CONTROL").ok().as_deref() == Some("true")
                && env::var("AIR_LOCAL_CONSENT").ok().as_deref() == Some("true")
        })));
        return;
    }
    let mut input = String::new();
    if io::stdin().read_to_string(&mut input).is_err() { println!("{}", failure("Unable to read request")); return; }
    let parsed: Result<Operation, _> = serde_json::from_str(&input);
    let result = match parsed { Ok(op) => native::execute(op), Err(e) => Err(format!("Invalid operation: {e}")) };
    match result { Ok(value) => println!("{}", success(value)), Err(message) => println!("{}", failure(message)) }
}

#[cfg(not(windows))]
fn main() {
    let _ = io::stdin();
    println!("{}", failure("The Windows adapter can only run on Windows."));
}
