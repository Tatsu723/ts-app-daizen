import { createContext } from 'react';

export const ChapterContext = createContext<{ chapterId: string }>({ chapterId: 'unknown' });
