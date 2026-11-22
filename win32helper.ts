import { RpcExtendClient1, RpcExtendClientCallable, RpcExtendClientObject, TableSerializer } from 'pxprpc/extend'
import { getRpc4RuntimeBridge0 } from 'partic2/pxprpcBinding/rpcregistry';
import { Serializer } from 'pxprpc/base';
import { getRpcFunctionOn } from 'partic2/pxprpcBinding/utils';

export interface Rect {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export interface WindowInfo extends Rect {
    handle: BigInt;
    title: string;
}

export interface MonitorInfo extends Rect {
    handle: BigInt;
    primary: number;
    workLeft: number;
    workTop: number;
    workRight: number;
    workBottom: number;
    dpiX: number;
    dpiY: number;
}

export interface MemoryStatus {
    totalPhys: BigInt;
    availPhys: BigInt;
    totalPageFile: BigInt;
    availPageFile: BigInt;
    totalVirtual: BigInt;
    availVirtual: BigInt;
    memoryLoad: number;
}

export interface PowerStatus {
    aclineStatus: number;
    batteryFlag: number;
    batteryLifePercent: number;
    batteryLifeTime: number;
}

//keyEvent layout: low 16 bits vkCode, 0x100000 ctrl, 0x200000 shift,
//0x400000 alt, 0x800000 keyup.
export interface KeyboardEvent {
    type: number;
    keyEvent: number;
}

//message is the WM_* value, x/y are screen coordinates, data is mouseData.
export interface MouseHookEvent {
    type: number;
    message: number;
    x: number;
    y: number;
    data: number;
}

/*
type:
#define INPUT_MOUSE 0
#define INPUT_KEYBOARD 1
#define INPUT_HARDWARE 2

dwFlags:
#define KEYEVENTF_EXTENDEDKEY 0x0001
#define KEYEVENTF_KEYUP 0x0002
#define KEYEVENTF_UNICODE 0x0004
#define KEYEVENTF_SCANCODE 0x0008

#define MOUSEEVENTF_MOVE 0x0001
#define MOUSEEVENTF_LEFTDOWN 0x0002
#define MOUSEEVENTF_LEFTUP 0x0004
#define MOUSEEVENTF_RIGHTDOWN 0x0008
#define MOUSEEVENTF_RIGHTUP 0x0010
#define MOUSEEVENTF_MIDDLEDOWN 0x0020
#define MOUSEEVENTF_MIDDLEUP 0x0040
#define MOUSEEVENTF_XDOWN 0x0080
#define MOUSEEVENTF_XUP 0x0100
#define MOUSEEVENTF_WHEEL 0x0800
#if _WIN32_WINNT >= 0x0600
#define MOUSEEVENTF_HWHEEL 0x01000
#endif
#if WINVER >= 0x0600
#define MOUSEEVENTF_MOVE_NOCOALESCE 0x2000
#endif
#define MOUSEEVENTF_VIRTUALDESK 0x4000
#define MOUSEEVENTF_ABSOLUTE 0x8000
*/
export interface InputEvent {
    type: number;
    dwFlags: number;
    ki?: { wVk: number };
    mi?: { dx: number, dy: number, mouseData: number };
}

export class Invoker {
    rpc__client?: RpcExtendClient1;
    rpc__RemoteFuncs = {} as { [k: string]: RpcExtendClientCallable | undefined | null };
    async useClient(client: RpcExtendClient1) {
        this.rpc__client = client;
        this.rpc__RemoteFuncs = {}
    }

    protected async func(name: string, typedecl: string): Promise<RpcExtendClientCallable> {
        let fn = await getRpcFunctionOn(this.rpc__client!, 'pxprpc_win32helpers.' + name, typedecl);
        if (fn == null) {
            throw new Error('RPC function not found: pxprpc_win32helpers.' + name);
        }
        return fn;
    }

    protected decodeRect(buf: Uint8Array): Rect {
        let ser = new Serializer().prepareUnserializing(buf);
        return { left: ser.getInt(), top: ser.getInt(), right: ser.getInt(), bottom: ser.getInt() };
    }

    //---- screen ----

    async TakeScreenShot(memchunk: RpcExtendClientObject): Promise<number> {
        let __v1 = await this.func('TakeScreenShot', 'o->i');
        let __v2 = await __v1.call(memchunk);
        return __v2
    }

    async CaptureScreen(memchunk: RpcExtendClientObject, includeCursor: number): Promise<number> {
        let __v1 = await this.func('CaptureScreen', 'oi->i');
        let __v2 = await __v1.call(memchunk, includeCursor);
        return __v2
    }

    async CaptureWindow(hwnd: BigInt, memchunk: RpcExtendClientObject, flags: number): Promise<number> {
        let __v1 = await this.func('CaptureWindow', 'loi->i');
        let __v2 = await __v1.call(hwnd, memchunk, flags);
        return __v2
    }

    async GetMonitors(): Promise<MonitorInfo[]> {
        let __v1 = await this.func('GetMonitors', '->b');
        let __v2 = await __v1.call();
        let t1 = new TableSerializer().load(__v2);
        return t1.toMapArray();
    }

    async GetCursorPos(): Promise<{ x: number, y: number }> {
        let __v1 = await this.func('GetCursorPos', '->b');
        let __v2 = await __v1.call();
        let ser = new Serializer().prepareUnserializing(__v2);
        return { x: ser.getInt(), y: ser.getInt() };
    }

    //---- clipboard ----

    async GetClipboardText(): Promise<string> {
        let __v1 = await this.func('GetClipboardText', '->s');
        let __v2 = await __v1.call();
        return __v2
    }

    async SetClipboardText(text: string): Promise<void> {
        let __v1 = await this.func('SetClipboardText', 's->');
        let __v2 = await __v1.call(text);
        return
    }

    async GetClipboardSequenceNumber(): Promise<BigInt> {
        let __v1 = await this.func('GetClipboardSequenceNumber', '->l');
        let __v2 = await __v1.call();
        return __v2
    }

    //---- input ----

    async CreateKeyboardEventListener(): Promise<RpcExtendClientCallable> {
        let __v1 = await this.func('CreateKeyboardEventListener', '->o');
        let __v2 = await (await __v1.call() as RpcExtendClientObject).asCallable();
        return __v2.typedecl('->ii');
    }

    async CreateMouseEventListener(): Promise<RpcExtendClientCallable> {
        let __v1 = await this.func('CreateMouseEventListener', '->o');
        let __v2 = await (await __v1.call() as RpcExtendClientObject).asCallable();
        return __v2.typedecl('->iiiii');
    }

    async CreateHotkeyEventListener(): Promise<RpcExtendClientCallable> {
        let __v1 = await this.func('CreateHotkeyEventListener', '->o');
        let __v2 = await (await __v1.call() as RpcExtendClientObject).asCallable();
        return __v2.typedecl('->i');
    }

    async RegisterHotKey(id: number, modifiers: number, vk: number): Promise<void> {
        let __v1 = await this.func('RegisterHotKey', 'iii->');
        let __v2 = await __v1.call(id, modifiers, vk);
        return
    }

    async UnregisterHotKey(id: number): Promise<void> {
        let __v1 = await this.func('UnregisterHotKey', 'i->');
        let __v2 = await __v1.call(id);
        return
    }

    async GetKeyState(keys: number[]): Promise<Uint8Array> {
        let __v1 = await this.func('GetKeyState', 'b->b');
        let t1 = new Uint8Array(keys);
        let __v2 = await __v1.call(t1);
        return __v2;
    }

    async SendInput(events: InputEvent[]): Promise<void> {
        let ser = new Serializer().prepareSerializing(64);
        ser.putInt(events.length);
        for (let t1 of events) {
            ser.putInt(t1.type);
            ser.putInt(t1.dwFlags);
            if (t1.type === 1) {
                ser.putInt(t1.ki!.wVk);
            } else {
                ser.putInt(t1.mi!.dx);
                ser.putInt(t1.mi!.dy);
                ser.putInt(t1.mi!.mouseData);
            }
        }
        let __v1 = await this.func('SendInput', 'b->');
        let __v2 = await __v1.call(ser.build());
        return
    }

    async SetCursorPos(x: number, y: number): Promise<void> {
        let __v1 = await this.func('SetCursorPos', 'ii->');
        let __v2 = await __v1.call(x, y);
        return
    }

    //---- window ----

    async EnumWindows(): Promise<WindowInfo[]> {
        let __v1 = await this.func('EnumWindows', '->b');
        let __v2 = await __v1.call();
        let t1 = new TableSerializer().load(__v2);
        return t1.toMapArray();
    }

    async GetForegroundWindow(): Promise<BigInt> {
        let __v1 = await this.func('GetForegroundWindow', '->l');
        let __v2 = await __v1.call();
        return __v2
    }

    async GetWindowText(hwnd: BigInt): Promise<string> {
        let __v1 = await this.func('GetWindowText', 'l->s');
        let __v2 = await __v1.call(hwnd);
        return __v2
    }

    async SetWindowText(hwnd: BigInt, text: string): Promise<void> {
        let __v1 = await this.func('SetWindowText', 'ls->');
        let __v2 = await __v1.call(hwnd, text);
        return
    }

    async GetClassName(hwnd: BigInt): Promise<string> {
        let __v1 = await this.func('GetClassName', 'l->s');
        let __v2 = await __v1.call(hwnd);
        return __v2
    }

    async FindWindow(className: string, windowTitle: string): Promise<BigInt> {
        let __v1 = await this.func('FindWindow', 'ss->l');
        let __v2 = await __v1.call(className, windowTitle);
        return __v2
    }

    async SetWindowPos(hwnd: BigInt, insertAfter: BigInt, x: number, y: number, width: number, height: number, flags: number): Promise<void> {
        let __v1 = await this.func('SetWindowPos', 'lliiiii->');
        let __v2 = await __v1.call(hwnd, insertAfter, x, y, width, height, flags);
        return
    }

    async MoveWindow(hwnd: BigInt, x: number, y: number, width: number, height: number, repaint: number): Promise<void> {
        let __v1 = await this.func('MoveWindow', 'liiiii->');
        let __v2 = await __v1.call(hwnd, x, y, width, height, repaint);
        return
    }

    async ShowWindow(hwnd: BigInt, cmd: number): Promise<number> {
        let __v1 = await this.func('ShowWindow', 'li->i');
        let __v2 = await __v1.call(hwnd, cmd);
        return __v2
    }

    async GetWindowRect(hwnd: BigInt): Promise<Rect> {
        let __v1 = await this.func('GetWindowRect', 'l->b');
        let __v2 = await __v1.call(hwnd);
        return this.decodeRect(__v2);
    }

    //Visual bounds without the invisible resize border that GetWindowRect includes.
    async GetWindowFrameBounds(hwnd: BigInt): Promise<Rect> {
        let __v1 = await this.func('GetWindowFrameBounds', 'l->b');
        let __v2 = await __v1.call(hwnd);
        return this.decodeRect(__v2);
    }

    async GetWindowLong(hwnd: BigInt, index: number): Promise<BigInt> {
        let __v1 = await this.func('GetWindowLong', 'li->l');
        let __v2 = await __v1.call(hwnd, index);
        return __v2
    }

    async SetWindowLong(hwnd: BigInt, index: number, value: BigInt): Promise<BigInt> {
        let __v1 = await this.func('SetWindowLong', 'lil->l');
        let __v2 = await __v1.call(hwnd, index, value);
        return __v2
    }

    async SetWindowZIndex(hwnd: BigInt, pos: 'topmost' | 'top' | 'notopmost' | 'bottom'): Promise<void> {
        let __v1 = await this.func('SetWindowZIndex', 'ls->');
        let __v2 = await __v1.call(hwnd, pos);
        return
    }

    async SetLayeredWindowAttributes(hwnd: BigInt, colorKey: number, alpha: number, flags: number): Promise<void> {
        let __v1 = await this.func('SetLayeredWindowAttributes', 'liii->');
        let __v2 = await __v1.call(hwnd, colorKey, alpha, flags);
        return
    }

    //affinity: WDA_NONE 0, WDA_MONITOR 1, WDA_EXCLUDEFROMCAPTURE 0x11.
    async SetWindowDisplayAffinity(hwnd: BigInt, affinity: number): Promise<void> {
        let __v1 = await this.func('SetWindowDisplayAffinity', 'li->');
        let __v2 = await __v1.call(hwnd, affinity);
        return
    }

    async GetWindowThreadProcessId(hwnd: BigInt): Promise<BigInt> {
        let __v1 = await this.func('GetWindowThreadProcessId', 'l->l');
        let __v2 = await __v1.call(hwnd);
        return __v2
    }

    async GetWindowProcessPath(hwnd: BigInt): Promise<string> {
        let __v1 = await this.func('GetWindowProcessPath', 'l->s');
        let __v2 = await __v1.call(hwnd);
        return __v2
    }

    async PostMessage(hwnd: BigInt, message: number, wParam: BigInt, lParam: BigInt): Promise<void> {
        let __v1 = await this.func('PostMessage', 'lill->');
        let __v2 = await __v1.call(hwnd, message, wParam, lParam);
        return
    }

    //---- system ----

    async GetSystemMetrics(index: number): Promise<number> {
        let __v1 = await this.func('GetSystemMetrics', 'i->i');
        let __v2 = await __v1.call(index);
        return __v2
    }

    async GetMemoryStatus(): Promise<MemoryStatus> {
        let __v1 = await this.func('GetMemoryStatus', '->b');
        let __v2 = await __v1.call();
        let ser = new Serializer().prepareUnserializing(__v2);
        return {
            totalPhys: ser.getLong(),
            availPhys: ser.getLong(),
            totalPageFile: ser.getLong(),
            availPageFile: ser.getLong(),
            totalVirtual: ser.getLong(),
            availVirtual: ser.getLong(),
            memoryLoad: ser.getInt()
        };
    }

    async GetIdleTime(): Promise<BigInt> {
        let __v1 = await this.func('GetIdleTime', '->l');
        let __v2 = await __v1.call();
        return __v2
    }

    async GetPowerStatus(): Promise<PowerStatus> {
        let __v1 = await this.func('GetPowerStatus', '->b');
        let __v2 = await __v1.call();
        let ser = new Serializer().prepareUnserializing(__v2);
        return {
            aclineStatus: ser.getInt(),
            batteryFlag: ser.getInt(),
            batteryLifePercent: ser.getInt(),
            batteryLifeTime: ser.getInt()
        };
    }

    async ShellExecute(verb: string, file: string, parameters: string, directory: string, show: number): Promise<BigInt> {
        let __v1 = await this.func('ShellExecute', 'ssssi->l');
        let __v2 = await __v1.call(verb, file, parameters, directory, show);
        return __v2
    }

    async GetUserName(): Promise<string> {
        let __v1 = await this.func('GetUserName', '->s');
        let __v2 = await __v1.call();
        return __v2
    }

    async GetComputerName(): Promise<string> {
        let __v1 = await this.func('GetComputerName', '->s');
        let __v2 = await __v1.call();
        return __v2
    }

    async GetTempPath(): Promise<string> {
        let __v1 = await this.func('GetTempPath', '->s');
        let __v2 = await __v1.call();
        return __v2
    }

    //name: desktop, documents, downloads, pictures, music, videos, appdata,
    //localappdata, programdata, public, profile, savedgames (case insensitive).
    async GetKnownFolder(name: string): Promise<string> {
        let __v1 = await this.func('GetKnownFolder', 's->s');
        let __v2 = await __v1.call(name);
        return __v2
    }

    async MessageBox(title: string, text: string, type: number): Promise<number> {
        let __v1 = await this.func('MessageBox', 'ssi->i');
        let __v2 = await __v1.call(title, text, type);
        return __v2
    }

    //---- dialogs ----

    //filter: "Description|*.ext;*.ext2|Description2|*.ext3".
    //Empty string result means the user cancelled.
    async OpenFileDialog(title: string, filter: string, initialDir: string): Promise<string> {
        let __v1 = await this.func('OpenFileDialog', 'sss->s');
        let __v2 = await __v1.call(title, filter, initialDir);
        return __v2
    }

    async SaveFileDialog(title: string, filter: string, initialDir: string, defaultName: string): Promise<string> {
        let __v1 = await this.func('SaveFileDialog', 'ssss->s');
        let __v2 = await __v1.call(title, filter, initialDir, defaultName);
        return __v2
    }
}


export let defaultInvoker: Invoker | null = null

export async function ensureDefaultInvoker() {
    if (defaultInvoker == null) {
        defaultInvoker = new Invoker();
        defaultInvoker.useClient(await getRpc4RuntimeBridge0());
    }
}