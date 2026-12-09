import type { RpcExtendClientObject } from 'pxprpc/extend';
import { getRpc4RuntimeBridge0 } from 'partic2/pxprpcBinding/rpcregistry';
import { getRpcFunctionOn } from 'partic2/pxprpcBinding/utils';
import type { InputEvent } from './win32helper';
import type { Invoker as LinuxHelperInvoker } from './linuxhelper';

//Shared result types, identical in both platform bindings.
export type { Rect, WindowInfo, MonitorInfo, MemoryStatus, PowerStatus, KeyboardEvent, MouseHookEvent, InputEvent } from './win32helper';

export type Platform = 'win32' | 'linux';

//The Linux binding is the cross platform contract: win32helper.Invoker provides
//the same public methods (plus a few Windows only ones that are not exposed here).
type GuiInvoker = Omit<LinuxHelperInvoker, 'func' | 'decodeRect'>;

export type UiEvent = {
    type: 'key up' | 'key down'
    key: number
} | {
    type: 'mouse up' | 'mouse down',
    key: 'left' | 'right' | 'middle'
} | {
    type: 'mouse move absolutely',
    x: number, y: number
} | {
    type: 'mouse wheel',
    offset: number
}

function detectPlatformHint(): Platform {
    let g = globalThis as any;
    let name: string | null = null;
    if (g.process != null && typeof g.process.platform === 'string') {
        name = g.process.platform;
    } else if (g.os != null && typeof g.os.platform === 'function') {
        name = g.os.platform();
    }
    if (name != null) {
        if (name.startsWith('win')) return 'win32';
        if (name === 'linux') return 'linux';
    }
    let ua = typeof g.navigator?.userAgent === 'string' ? g.navigator.userAgent : '';
    if (ua.includes('Linux')) return 'linux';
    return 'win32';
}

let platformPromise: Promise<Platform> | null = null;

//Detected from the functions the runtime bridge actually registered, so a
//remote Linux runtime is detected correctly from a browser client as well.
export function getPlatform(): Promise<Platform> {
    if (platformPromise == null) {
        platformPromise = (async () => {
            try {
                let client = await getRpc4RuntimeBridge0();
                let linuxFunc = await getRpcFunctionOn(client, 'pxprpc_linuxhelper.GetMemoryStatus', '->b');
                if (linuxFunc != null) return 'linux';
                let win32Func = await getRpcFunctionOn(client, 'pxprpc_win32helpers.GetMemoryStatus', '->b');
                if (win32Func != null) return 'win32';
            } catch (e) {
                //Fall back to local detection below.
            }
            return detectPlatformHint();
        })();
    }
    return platformPromise;
}

let helperPromise: Promise<GuiInvoker> | null = null;

//Lazily picks the platform binding on first use.
export async function getInvoker(): Promise<GuiInvoker> {
    if (helperPromise == null) {
        helperPromise = (async () => {
            if (await getPlatform() === 'linux') {
                let mod = await import('./linuxhelper');
                await mod.ensureDefaultInvoker();
                return mod.defaultInvoker!;
            }
            let mod = await import('./win32helper');
            await mod.ensureDefaultInvoker();
            return mod.defaultInvoker! as GuiInvoker;
        })();
    }
    return helperPromise;
}

//Windows virtual key code -> X11 keycode (evdev scancode + 8, US layout).
const vkToX11Keycode: { [vk: number]: number } = {
    0x08: 22, 0x09: 23, 0x0D: 36, 0x13: 127, 0x14: 66, 0x1B: 9, 0x20: 65,
    0x10: 50, 0x11: 37, 0x12: 64, 0x5B: 133, 0x5C: 134,
    0xA0: 50, 0xA1: 62, 0xA2: 37, 0xA3: 105, 0xA4: 64, 0xA5: 108,
    0x21: 112, 0x22: 117, 0x23: 115, 0x24: 110, 0x25: 113, 0x26: 111, 0x27: 114, 0x28: 116,
    0x2C: 107, 0x2D: 118, 0x2E: 119, 0x90: 77, 0x91: 78,
    0x60: 90, 0x61: 87, 0x62: 88, 0x63: 89, 0x64: 83, 0x65: 84,
    0x66: 85, 0x67: 79, 0x68: 80, 0x69: 81,
    0x6A: 63, 0x6B: 86, 0x6D: 82, 0x6E: 91, 0x6F: 106,
    0xBA: 47, 0xBB: 21, 0xBC: 59, 0xBD: 20, 0xBE: 60, 0xBF: 61, 0xC0: 49,
    0xDB: 34, 0xDC: 51, 0xDD: 35, 0xDE: 48, 0xE2: 94,
};
{
    let letters = 'abcdefghijklmnopqrstuvwxyz';
    let letterKeycodes = [38, 56, 54, 40, 26, 41, 42, 43, 31, 44, 45, 46, 58,
        57, 32, 33, 24, 27, 39, 28, 30, 55, 25, 53, 29, 52];
    for (let i = 0; i < letters.length; i++) {
        vkToX11Keycode[0x41 + i] = letterKeycodes[i];
    }
    //VK '0'-'9' -> X keycode 0,1..9
    let digitKeycodes = [19, 10, 11, 12, 13, 14, 15, 16, 17, 18];
    for (let i = 0; i < 10; i++) {
        vkToX11Keycode[0x30 + i] = digitKeycodes[i];
    }
    //VK_F1 - VK_F12
    let fKeycodes = [67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 95, 96];
    for (let i = 0; i < fKeycodes.length; i++) {
        vkToX11Keycode[0x70 + i] = fKeycodes[i];
    }
}

function vkToKeycode(vk: number): number {
    let keycode = vkToX11Keycode[vk];
    if (keycode == null) {
        throw new Error('Unsupported VK code on Linux: 0x' + vk.toString(16));
    }
    return keycode;
}

function nativeKey(vk: number, plat: Platform): number {
    return plat === 'linux' ? vkToKeycode(vk) : vk;
}

let desktopBoundsCache: { left: number, top: number, right: number, bottom: number } | null = null;

//Win32 absolute mouse coordinates are normalized over the virtual desktop.
async function virtualDesktopBounds(inv: GuiInvoker): Promise<{ left: number, top: number, right: number, bottom: number }> {
    if (desktopBoundsCache == null) {
        let monitors = await inv.GetMonitors();
        if (monitors.length === 0) {
            throw new Error('No monitor reported by the runtime bridge');
        }
        let bounds = {
            left: monitors[0].left, top: monitors[0].top,
            right: monitors[0].right, bottom: monitors[0].bottom
        };
        for (let monitor of monitors) {
            bounds.left = Math.min(bounds.left, monitor.left);
            bounds.top = Math.min(bounds.top, monitor.top);
            bounds.right = Math.max(bounds.right, monitor.right);
            bounds.bottom = Math.max(bounds.bottom, monitor.bottom);
        }
        desktopBoundsCache = bounds;
    }
    return desktopBoundsCache;
}

//---- input ----

//key is always a Windows virtual key code; on Linux it is mapped to the X11
//keycode internally, mouse coordinates are always screen pixels.
export async function sendInput(evts: Array<UiEvent>) {
    let inv = await getInvoker();
    let plat = await getPlatform();
    let nativeEvents: InputEvent[] = [];
    for (let t1 of evts) {
        switch (t1.type) {
            case 'key down':
                nativeEvents.push({ type: 1, dwFlags: 0, ki: { wVk: nativeKey(t1.key, plat) } });
                break;
            case 'key up':
                nativeEvents.push({ type: 1, dwFlags: 2, ki: { wVk: nativeKey(t1.key, plat) } });
                break;
            case 'mouse up':
                switch (t1.key) {
                    case 'left':
                        nativeEvents.push({ type: 0, dwFlags: 4, mi: { dx: 0, dy: 0, mouseData: 0 } });
                        break;
                    case 'right':
                        nativeEvents.push({ type: 0, dwFlags: 0x10, mi: { dx: 0, dy: 0, mouseData: 0 } });
                        break;
                    case 'middle':
                        nativeEvents.push({ type: 0, dwFlags: 0x40, mi: { dx: 0, dy: 0, mouseData: 0 } });
                        break;
                }
                break;
            case 'mouse down':
                switch (t1.key) {
                    case 'left':
                        nativeEvents.push({ type: 0, dwFlags: 2, mi: { dx: 0, dy: 0, mouseData: 0 } });
                        break;
                    case 'right':
                        nativeEvents.push({ type: 0, dwFlags: 0x8, mi: { dx: 0, dy: 0, mouseData: 0 } });
                        break;
                    case 'middle':
                        nativeEvents.push({ type: 0, dwFlags: 0x20, mi: { dx: 0, dy: 0, mouseData: 0 } });
                        break;
                }
                break;
            case 'mouse move absolutely': {
                if (plat === 'linux') {
                    //X11 takes root window pixels directly.
                    nativeEvents.push({
                        type: 0, dwFlags: 0x0001,
                        mi: { dx: Math.round(t1.x), dy: Math.round(t1.y), mouseData: 0 }
                    });
                } else {
                    let bounds = await virtualDesktopBounds(inv);
                    let width = bounds.right - bounds.left;
                    let height = bounds.bottom - bounds.top;
                    nativeEvents.push({
                        //MOUSEEVENTF_ABSOLUTE | MOUSEEVENTF_VIRTUALDESK | MOUSEEVENTF_MOVE
                        type: 0, dwFlags: 0xC001,
                        mi: {
                            dx: Math.round((t1.x - bounds.left) * 0x10000 / width),
                            dy: Math.round((t1.y - bounds.top) * 0x10000 / height),
                            mouseData: 0
                        }
                    });
                }
                break;
            }
            case 'mouse wheel':
                nativeEvents.push({ type: 0, dwFlags: 0x0800, mi: { dx: 0, dy: 0, mouseData: t1.offset } });
                break;
        }
    }
    await inv.SendInput(nativeEvents);
}

export async function setCursorPos(x: number, y: number): Promise<void> {
    let inv = await getInvoker();
    await inv.SetCursorPos(x, y);
}

export async function getCursorPos(): Promise<{ x: number, y: number }> {
    let inv = await getInvoker();
    return await inv.GetCursorPos();
}

export async function createKeyboardEventListener() {
    let inv = await getInvoker();
    return await inv.CreateKeyboardEventListener();
}

export async function createMouseEventListener() {
    let inv = await getInvoker();
    return await inv.CreateMouseEventListener();
}

export async function createHotkeyEventListener() {
    let inv = await getInvoker();
    return await inv.CreateHotkeyEventListener();
}

//key is a VK code, modifiers use MOD_ALT 1, MOD_CONTROL 2, MOD_SHIFT 4, MOD_WIN 8.
export async function registerHotKey(id: number, modifiers: number, key: number): Promise<void> {
    let inv = await getInvoker();
    await inv.RegisterHotKey(id, modifiers, nativeKey(key, await getPlatform()));
}

export async function unregisterHotKey(id: number): Promise<void> {
    let inv = await getInvoker();
    await inv.UnregisterHotKey(id);
}

//keys are VK codes, one 0/1 byte per key is returned.
export async function getKeyState(keys: number[]): Promise<Uint8Array> {
    let inv = await getInvoker();
    let nativeKeys = (await getPlatform()) === 'linux' ? keys.map(vkToKeycode) : keys;
    return await inv.GetKeyState(nativeKeys);
}

//---- screen ----

export async function takeScreenShot(memchunk: RpcExtendClientObject): Promise<number> {
    let inv = await getInvoker();
    return await inv.TakeScreenShot(memchunk);
}

export async function captureScreen(memchunk: RpcExtendClientObject, includeCursor: number): Promise<number> {
    let inv = await getInvoker();
    return await inv.CaptureScreen(memchunk, includeCursor);
}

//flags is only honoured on Windows.
export async function captureWindow(hwnd: BigInt, memchunk: RpcExtendClientObject, flags: number): Promise<number> {
    let inv = await getInvoker();
    return await inv.CaptureWindow(hwnd, memchunk, flags);
}

export async function getMonitors() {
    let inv = await getInvoker();
    return await inv.GetMonitors();
}

//---- clipboard ----

export async function getClipboardText(): Promise<string> {
    let inv = await getInvoker();
    return await inv.GetClipboardText();
}

export async function setClipboardText(text: string): Promise<void> {
    let inv = await getInvoker();
    await inv.SetClipboardText(text);
}

export async function getClipboardSequenceNumber(): Promise<BigInt> {
    let inv = await getInvoker();
    return await inv.GetClipboardSequenceNumber();
}

//---- window ----

export async function enumWindows() {
    let inv = await getInvoker();
    return await inv.EnumWindows();
}

export async function getForegroundWindow(): Promise<BigInt> {
    let inv = await getInvoker();
    return await inv.GetForegroundWindow();
}

export async function getWindowText(hwnd: BigInt): Promise<string> {
    let inv = await getInvoker();
    return await inv.GetWindowText(hwnd);
}

export async function setWindowText(hwnd: BigInt, text: string): Promise<void> {
    let inv = await getInvoker();
    await inv.SetWindowText(hwnd, text);
}

export async function getClassName(hwnd: BigInt): Promise<string> {
    let inv = await getInvoker();
    return await inv.GetClassName(hwnd);
}

//Empty className or windowTitle matches any window.
export async function findWindow(className: string, windowTitle: string): Promise<BigInt> {
    let inv = await getInvoker();
    return await inv.FindWindow(className, windowTitle);
}

export async function setWindowPos(hwnd: BigInt, insertAfter: BigInt, x: number, y: number,
    width: number, height: number, flags: number): Promise<void> {
    let inv = await getInvoker();
    await inv.SetWindowPos(hwnd, insertAfter, x, y, width, height, flags);
}

export async function moveWindow(hwnd: BigInt, x: number, y: number, width: number, height: number,
    repaint: number): Promise<void> {
    let inv = await getInvoker();
    await inv.MoveWindow(hwnd, x, y, width, height, repaint);
}

export async function showWindow(hwnd: BigInt, cmd: number): Promise<number> {
    let inv = await getInvoker();
    return await inv.ShowWindow(hwnd, cmd);
}

export async function getWindowRect(hwnd: BigInt) {
    let inv = await getInvoker();
    return await inv.GetWindowRect(hwnd);
}

export async function getWindowFrameBounds(hwnd: BigInt) {
    let inv = await getInvoker();
    return await inv.GetWindowFrameBounds(hwnd);
}

export async function setWindowZIndex(hwnd: BigInt, pos: 'topmost' | 'top' | 'notopmost' | 'bottom'): Promise<void> {
    let inv = await getInvoker();
    await inv.SetWindowZIndex(hwnd, pos);
}

export async function setLayeredWindowAttributes(hwnd: BigInt, colorKey: number, alpha: number,
    flags: number): Promise<void> {
    let inv = await getInvoker();
    await inv.SetLayeredWindowAttributes(hwnd, colorKey, alpha, flags);
}

//Returns the owning process id (Windows returns the thread id instead).
export async function getWindowThreadProcessId(hwnd: BigInt): Promise<BigInt> {
    let inv = await getInvoker();
    return await inv.GetWindowThreadProcessId(hwnd);
}

export async function getWindowProcessPath(hwnd: BigInt): Promise<string> {
    let inv = await getInvoker();
    return await inv.GetWindowProcessPath(hwnd);
}

//---- system ----

export async function getMemoryStatus() {
    let inv = await getInvoker();
    return await inv.GetMemoryStatus();
}

export async function getIdleTime(): Promise<BigInt> {
    let inv = await getInvoker();
    return await inv.GetIdleTime();
}

export async function getPowerStatus() {
    let inv = await getInvoker();
    return await inv.GetPowerStatus();
}

export async function shellExecute(verb: string, file: string, parameters: string, directory: string,
    show: number): Promise<BigInt> {
    let inv = await getInvoker();
    return await inv.ShellExecute(verb, file, parameters, directory, show);
}

export async function getUserName(): Promise<string> {
    let inv = await getInvoker();
    return await inv.GetUserName();
}

export async function getComputerName(): Promise<string> {
    let inv = await getInvoker();
    return await inv.GetComputerName();
}

export async function getTempPath(): Promise<string> {
    let inv = await getInvoker();
    return await inv.GetTempPath();
}

//name: desktop, documents, downloads, pictures, music, videos, public,
//templates, profile, appdata, localappdata, cache, programdata.
export async function getKnownFolder(name: string): Promise<string> {
    let inv = await getInvoker();
    return await inv.GetKnownFolder(name);
}

export async function messageBox(title: string, text: string, type: number): Promise<number> {
    let inv = await getInvoker();
    return await inv.MessageBox(title, text, type);
}

//---- dialogs ----

//filter: "Description|*.ext;*.ext2|Description2|*.ext3", empty result means cancel.
export async function openFileDialog(title: string, filter: string, initialDir: string): Promise<string> {
    let inv = await getInvoker();
    return await inv.OpenFileDialog(title, filter, initialDir);
}

export async function saveFileDialog(title: string, filter: string, initialDir: string,
    defaultName: string): Promise<string> {
    let inv = await getInvoker();
    return await inv.SaveFileDialog(title, filter, initialDir, defaultName);
}
