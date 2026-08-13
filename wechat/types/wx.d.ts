interface MiniProgramPage {
  setData(data: Record<string, unknown>, callback?: () => void): void
  triggerEvent(name: string, detail?: unknown): void
}

declare function Page<T extends object>(options: T & ThisType<T & MiniProgramPage>): void
declare function Component<T extends object>(options: T & ThisType<T & MiniProgramPage>): void
declare function App<T extends object>(options: T & ThisType<T>): void
declare function getCurrentPages(): unknown[]
declare const wx: any
declare function setTimeout(callback: () => void, delay?: number): unknown

interface MiniProgramInputEvent { detail: { value: string } }
interface MiniProgramSwitchEvent { detail: { value: boolean } }
interface MiniProgramPickerEvent { detail: { value: string } }
interface MiniProgramTapEvent { currentTarget: { dataset: Record<string, string> }; detail?: Record<string, unknown> }
