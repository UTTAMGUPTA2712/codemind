export interface FileNode {
    name: string;
    path: string;
    kind: 'file' | 'directory';
    children?: FileNode[];
}
