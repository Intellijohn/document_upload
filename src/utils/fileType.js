import {
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
} from 'lucide-react';

const CATEGORIES = [
  { tone: 'pdf', icon: FileText, extensions: ['pdf'], mime: /^application\/(x-)?pdf$/ },
  {
    tone: 'image',
    icon: FileImage,
    extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'heic', 'heif', 'tif', 'tiff', 'ico'],
    mime: /^image\//,
  },
  {
    tone: 'sheet',
    icon: FileSpreadsheet,
    extensions: ['xls', 'xlsx', 'xlsm', 'csv', 'tsv', 'ods', 'numbers'],
    mime: /(spreadsheet|excel|csv)/,
  },
  {
    tone: 'slides',
    icon: Presentation,
    extensions: ['ppt', 'pptx', 'odp', 'key'],
    mime: /(presentation|powerpoint)/,
  },
  {
    tone: 'doc',
    icon: FileText,
    extensions: ['doc', 'docx', 'odt', 'rtf', 'txt', 'md', 'pages'],
    mime: /(wordprocessing|msword|^text\/plain|rtf)/,
  },
  {
    tone: 'archive',
    icon: FileArchive,
    extensions: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz'],
    mime: /(zip|compressed|tar|rar|7z)/,
  },
  {
    tone: 'video',
    icon: FileVideo,
    extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm', 'wmv', 'm4v'],
    mime: /^video\//,
  },
  {
    tone: 'audio',
    icon: FileAudio,
    extensions: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'wma'],
    mime: /^audio\//,
  },
  {
    tone: 'code',
    icon: FileCode,
    extensions: ['json', 'xml', 'html', 'htm', 'js', 'ts', 'css', 'py', 'java', 'sql', 'yml', 'yaml'],
    mime: /(json|xml|javascript|html)/,
  },
];

export function getExtension(name = '') {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
}

/**
 * Picks an icon, colour tone and short badge label for any file,
 * based on its extension first and MIME type second.
 */
export function describeFile(file) {
  const extension = getExtension(file?.name);
  const type = file?.type || '';
  const category =
    CATEGORIES.find((c) => extension && c.extensions.includes(extension)) ||
    CATEGORIES.find((c) => type && c.mime.test(type));

  return {
    icon: category?.icon ?? File,
    tone: category?.tone ?? 'other',
    badge: extension ? extension.slice(0, 4).toUpperCase() : 'FILE',
  };
}
