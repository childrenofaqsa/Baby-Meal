/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** Minimal File System Access API typings used for durable folder backups. */
type FileSystemPermissionMode = 'read' | 'readwrite'

interface FileSystemCreateWritableOptions {
  keepExistingData?: boolean
}

interface FileSystemWritableFileStream extends WritableStream {
  write(data: BufferSource | Blob | string): Promise<void>
  close(): Promise<void>
}

interface FileSystemFileHandle extends FileSystemHandle {
  createWritable(
    options?: FileSystemCreateWritableOptions,
  ): Promise<FileSystemWritableFileStream>
  getFile(): Promise<File>
}

interface FileSystemDirectoryHandle extends FileSystemHandle {
  readonly name: string
  getDirectoryHandle(
    name: string,
    options?: { create?: boolean },
  ): Promise<FileSystemDirectoryHandle>
  getFileHandle(
    name: string,
    options?: { create?: boolean },
  ): Promise<FileSystemFileHandle>
  queryPermission?(descriptor?: {
    mode?: FileSystemPermissionMode
  }): Promise<PermissionState>
  requestPermission?(descriptor?: {
    mode?: FileSystemPermissionMode
  }): Promise<PermissionState>
}

interface DirectoryPickerOptions {
  id?: string
  mode?: FileSystemPermissionMode
  startIn?:
    | 'desktop'
    | 'documents'
    | 'downloads'
    | 'music'
    | 'pictures'
    | 'videos'
    | FileSystemHandle
}

interface Window {
  showDirectoryPicker?: (options?: DirectoryPickerOptions) => Promise<FileSystemDirectoryHandle>
}

interface StorageManager {
  getDirectory?: () => Promise<FileSystemDirectoryHandle>
}
