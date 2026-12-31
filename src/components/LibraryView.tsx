import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  BookOpen,
  Youtube,
  Check,
  Trash2,
  Edit3,
  ExternalLink,
  CalendarPlus,
  History,
  X,
  Loader2,
  FolderPlus,
  Dumbbell,
  Play,
  Clock,
} from 'lucide-react';
import type { Activity, Book, Goal, Habit, LifeArea, VideoItem, VisualProfile } from '../types';
import { AREA_CONFIG, getProfileImages } from '../constants';
import { api } from '../utils/api';
import { formatShortDatePt, genId, toDateStr } from '../utils/date';
import { QUICK_WORKOUTS, type QuickWorkout } from '../workouts';
import { SafeImage } from './SafeImage';

export type LibraryTab = 'livros' | 'videos' | 'exercicios' | 'areas';

interface LibraryViewProps {
  token: string;
  visualProfile?: VisualProfile;
  initialTab?: LibraryTab;
  books: Book[];
  videos: VideoItem[];
  playlists: string[];
  activities: Activity[];
  goals: Goal[];
  habits: Habit[];
  onSaveBooks: (next: Book[]) => void;
  onSaveVideos: (next: VideoItem[]) => void;
  onSavePlaylists: (next: string[]) => void;
  onRequestDelete: (title: string, message: string, onConfirm: () => void) => void;
  onScheduleActivity: (draft: Partial<Activity>) => void;
  onStartWorkout: (workout: QuickWorkout) => void;
}

const BOOK_STATUS_LABEL: Record<Book['status'], string> = {
  quero_ler: 'Quero ler',
  a_ler: 'A ler',
  concluido: 'Concluído',
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  token,
  visualProfile = 'balanced',
  initialTab,
  books,
  videos,
  playlists,
  activities,
  goals,
  habits,
  onSaveBooks,
  onSaveVideos,
  onSavePlaylists,
  onRequestDelete,
  onScheduleActivity,
  onStartWorkout,
}) => {
  const profileImages = getProfileImages(visualProfile);
  const [tab, setTab] = useState<LibraryTab>(initialTab || 'livros');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  // Books state
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [bookSearchQuery, setBookSearchQuery] = useState('');
  const [bookSearchResults, setBookSearchResults] = useState<
    Array<{ externalKey: string; title: string; author: string; coverUrl: string; totalPages: number; year: number | null; description: string }>
  >([]);
  const [bookSearching, setBookSearching] = useState(false);
  const [bookSearchError, setBookSearchError] = useState('');
  const [bookStatusFilter, setBookStatusFilter] = useState<'todos' | Book['status']>('todos');
  const [logBook, setLogBook] = useState<Book | null>(null);
  const [logToPage, setLogToPage] = useState(0);
  const [logNote, setLogNote] = useState('');

  // Book form fields
  const [bTitle, setBTitle] = useState('');
  const [bAuthor, setBAuthor] = useState('');
  const [bDesc, setBDesc] = useState('');
  const [bCover, setBCover] = useState('');
  const [bTotal, setBTotal] = useState(250);
  const [bCurrent, setBCurrent] = useState(0);
  const [bDaily, setBDaily] = useState(20);
  const [bStatus, setBStatus] = useState<Book['status']>('a_ler');
  const [bArea, setBArea] = useState<LifeArea>('mental');

  // Videos state
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoImporting, setVideoImporting] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [videoPlaylistFilter, setVideoPlaylistFilter] = useState('todas');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showPlaylistInput, setShowPlaylistInput] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VideoItem | null>(null);
  const [vCategory, setVCategory] = useState('Estudo');
  const [vPlaylist, setVPlaylist] = useState(playlists[0] || 'Aprendizagem');
  const [vArea, setVArea] = useState<LifeArea>('mental');
  const [vNotes, setVNotes] = useState('');

  const openNewBook = (prefill?: { title: string; author: string; coverUrl: string; totalPages: number; description: string }) => {
    setEditingBook(null);
    setBTitle(prefill?.title || '');
    setBAuthor(prefill?.author || '');
    setBDesc(prefill?.description || '');
    setBCover(prefill?.coverUrl || '');
    setBTotal(prefill?.totalPages || 250);
    setBCurrent(0);
    setBDaily(20);
    setBStatus(prefill ? 'quero_ler' : 'a_ler');
    setBArea('mental');
    setBookModalOpen(true);
  };

  const openEditBook = (book: Book) => {
    setEditingBook(book);
    setBTitle(book.title);
    setBAuthor(book.author);
    setBDesc(book.description);
    setBCover(book.coverUrl);
    setBTotal(book.totalPages);
    setBCurrent(book.currentPage);
    setBDaily(book.dailyGoal);
    setBStatus(book.status);
    setBArea(book.area);
    setBookModalOpen(true);
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    const now = new Date().toISOString();
    const total = Math.max(1, Number(bTotal) || 1);
    const current = Math.max(0, Math.min(total, Number(bCurrent) || 0));
    const derivedStatus: Book['status'] = current >= total ? 'concluido' : bStatus;

    if (editingBook) {
      onSaveBooks(
        books.map((b) =>
          b.id === editingBook.id
            ? {
                ...b,
                title: bTitle.trim(),
                author: bAuthor.trim() || 'Autor desconhecido',
                description: bDesc.trim(),
                coverUrl: bCover.trim(),
                totalPages: total,
                currentPage: current,
                dailyGoal: Math.max(1, Number(bDaily) || 1),
                status: derivedStatus,
                area: bArea,
                updatedAt: now,
              }
            : b
        )
      );
    } else {
      const nextBook: Book = {
        id: genId(),
        title: bTitle.trim(),
        author: bAuthor.trim() || 'Autor desconhecido',
        description: bDesc.trim(),
        coverUrl: bCover.trim(),
        totalPages: total,
        currentPage: current,
        dailyGoal: Math.max(1, Number(bDaily) || 1),
        status: derivedStatus,
        area: bArea,
        logs:
          current > 0
            ? [{ id: genId(), date: toDateStr(), pagesRead: current, fromPage: 0, toPage: current, note: 'Progresso inicial' }]
            : [],
        createdAt: now,
        updatedAt: now,
      };
      onSaveBooks([nextBook, ...books]);
    }
    setBookModalOpen(false);
    setBookSearchResults([]);
    setBookSearchQuery('');
  };

  const handleSearchBooks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bookSearchQuery.trim().length < 2) return;
    setBookSearching(true);
    setBookSearchError('');
    try {
      const res = await api.searchBooks(token, bookSearchQuery.trim());
      setBookSearchResults(res.results);
      if (res.results.length === 0) {
        setBookSearchError('Nenhum livro encontrado. Podes adicionar manualmente.');
      }
    } catch (err) {
      setBookSearchError(err instanceof Error ? err.message : 'Erro ao pesquisar livros.');
    } finally {
      setBookSearching(false);
    }
  };

  const handleLogReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logBook) return;
    const to = Math.max(0, Math.min(logBook.totalPages, Number(logToPage) || 0));
    const pagesRead = Math.max(0, to - logBook.currentPage);
    const now = new Date().toISOString();
    const logEntry = {
      id: genId(),
      date: toDateStr(),
      pagesRead,
      fromPage: logBook.currentPage,
      toPage: to,
      note: logNote.trim() || undefined,
    };
    onSaveBooks(
      books.map((b) =>
        b.id === logBook.id
          ? {
              ...b,
              currentPage: to,
              status: to >= b.totalPages ? 'concluido' : 'a_ler',
              logs: [logEntry, ...b.logs].slice(0, 50),
              updatedAt: now,
            }
          : b
      )
    );
    setLogBook(null);
    setLogNote('');
  };

  const handleImportVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrlInput.trim()) return;
    setVideoImporting(true);
    setVideoError('');
    try {
      const meta = await api.fetchYouTubeMeta(token, videoUrlInput.trim());
      const newVideo: VideoItem = {
        id: genId(),
        url: meta.url,
        videoId: meta.videoId,
        title: meta.title,
        channel: meta.channel,
        thumbnailUrl: meta.thumbnailUrl,
        category: 'Estudo',
        playlist: playlists[0] || 'Aprendizagem',
        area: 'mental',
        watched: false,
        notes: '',
        createdAt: new Date().toISOString(),
      };
      onSaveVideos([newVideo, ...videos]);
      setVideoUrlInput('');
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Não foi possível importar o vídeo.');
    } finally {
      setVideoImporting(false);
    }
  };

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPlaylistName.trim();
    if (!clean || playlists.includes(clean)) return;
    onSavePlaylists([...playlists, clean]);
    setNewPlaylistName('');
    setShowPlaylistInput(false);
  };

  const handleSaveVideoEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVideo) return;
    onSaveVideos(
      videos.map((v) =>
        v.id === editingVideo.id
          ? { ...v, category: vCategory.trim() || 'Geral', playlist: vPlaylist, area: vArea, notes: vNotes.trim() }
          : v
      )
    );
    setEditingVideo(null);
  };

  const visibleBooks = books.filter((b) => bookStatusFilter === 'todos' || b.status === bookStatusFilter);
  const visibleVideos = videos.filter((v) => videoPlaylistFilter === 'todas' || v.playlist === videoPlaylistFilter);

  const allReadingLogs = books
    .flatMap((b) => b.logs.map((l) => ({ ...l, bookTitle: b.title })))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  const areasOrder: LifeArea[] = ['mental', 'fisico', 'espiritual', 'profissional'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101827] dark:text-white tracking-tight">
            Biblioteca e desenvolvimento
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Livros pessoais, vídeos do YouTube e as quatro áreas de crescimento.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 self-start">
          {[
            { id: 'livros' as const, label: 'Livros' },
            { id: 'videos' as const, label: 'Vídeos' },
            { id: 'exercicios' as const, label: 'Exercícios' },
            { id: 'areas' as const, label: '4 Áreas' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-[#101827] dark:bg-[#16A34A] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#101827] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* BOOKS TAB */}
      {tab === 'livros' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <form onSubmit={handleSearchBooks} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bookSearchQuery}
                  onChange={(e) => setBookSearchQuery(e.target.value)}
                  placeholder="Pesquisar livros reais (título ou autor)..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] pl-9 pr-3 py-2 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
                />
              </div>
              <button
                type="submit"
                disabled={bookSearching}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer inline-flex items-center gap-2"
              >
                {bookSearching && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Pesquisar</span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => openNewBook()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] px-4 py-2 text-sm font-medium text-white hover:opacity-90 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar manualmente</span>
            </button>
          </div>

          {bookSearchError && (
            <p className="text-sm text-amber-700 dark:text-amber-400">{bookSearchError}</p>
          )}

          {bookSearchResults.length > 0 && (
            <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white">
                  Resultados da pesquisa
                </h2>
                <button
                  type="button"
                  onClick={() => setBookSearchResults([])}
                  className="text-xs text-slate-500 hover:text-[#101827] dark:hover:text-white cursor-pointer"
                >
                  Limpar
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {bookSearchResults.map((res) => (
                  <div
                    key={res.externalKey}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 flex flex-col gap-3"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                      <SafeImage src={res.coverUrl} alt={res.title} fallbackType="book" fallbackTitle={res.title} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#101827] dark:text-white line-clamp-2">{res.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{res.author}</p>
                      <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                        {res.totalPages} págs.{res.year ? ` · ${res.year}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openNewBook(res)}
                      className="w-full rounded-lg bg-[#16A34A] hover:bg-[#15803D] py-1.5 text-xs font-medium text-white cursor-pointer"
                    >
                      Adicionar à biblioteca
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {(['todos', 'a_ler', 'quero_ler', 'concluido'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setBookStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  bookStatusFilter === s
                    ? 'bg-[#101827] dark:bg-white text-white dark:text-[#101827]'
                    : 'bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {s === 'todos' ? 'Todos' : BOOK_STATUS_LABEL[s]}
              </button>
            ))}
          </div>

          {visibleBooks.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-14 text-center">
              <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-[#101827] dark:text-white">A tua biblioteca de livros está vazia</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Pesquisa títulos reais acima ou adiciona um livro manualmente para acompanhar a tua leitura diária.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {visibleBooks.map((book) => {
                const pct = book.totalPages > 0 ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : 0;
                return (
                  <article
                    key={book.id}
                    className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-4 flex gap-4"
                  >
                    <div className="w-24 sm:w-28 shrink-0 aspect-[3/4] rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <SafeImage src={book.coverUrl} alt={book.title} fallbackType="book" fallbackTitle={book.title} />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {BOOK_STATUS_LABEL[book.status]} · {AREA_CONFIG[book.area].label}
                        </p>
                        <h3 className="mt-1 font-display text-sm font-semibold text-[#101827] dark:text-white line-clamp-2">
                          {book.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{book.author}</p>
                        {book.description && (
                          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{book.description}</p>
                        )}
                      </div>

                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          <span>
                            {book.currentPage}/{book.totalPages} págs.
                          </span>
                          <span className="text-[#16A34A] font-semibold">{pct}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                          <div className="h-full rounded-full bg-[#16A34A]" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400 tabular-nums">Meta diária: {book.dailyGoal} páginas</p>

                        <div className="mt-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setLogBook(book);
                              setLogToPage(Math.min(book.totalPages, book.currentPage + book.dailyGoal));
                            }}
                            className="flex-1 rounded-lg bg-[#101827] dark:bg-[#16A34A] py-1.5 text-xs font-medium text-white hover:opacity-90 cursor-pointer"
                          >
                            Registar leitura
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditBook(book)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#101827] dark:hover:text-white cursor-pointer"
                            aria-label="Editar livro"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRequestDelete(
                                'Eliminar livro',
                                `Queres remover "${book.title}" e o respetivo histórico de leitura?`,
                                () => onSaveBooks(books.filter((b) => b.id !== book.id))
                              )
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 cursor-pointer"
                            aria-label="Eliminar livro"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Reading History */}
          {allReadingLogs.length > 0 && (
            <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6">
              <div className="flex items-center gap-2 mb-4">
                <History className="w-4 h-4 text-slate-500" />
                <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white">
                  Histórico recente de leitura
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-700/70">
                {allReadingLogs.map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <span className="font-medium text-[#101827] dark:text-white">{log.bookTitle}</span>
                      {log.note && <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">· {log.note}</span>}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      +{log.pagesRead} págs. (pág. {log.toPage}) · {formatShortDatePt(log.date)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* VIDEOS TAB */}
      {tab === 'videos' && (
        <div className="space-y-6">
          <form
            onSubmit={handleImportVideo}
            className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Youtube className="w-4 h-4 text-red-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                required
                value={videoUrlInput}
                onChange={(e) => setVideoUrlInput(e.target.value)}
                placeholder="Cola o URL do YouTube (ex.: https://www.youtube.com/watch?v=...)"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] pl-9 pr-3 py-2 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
              />
            </div>
            <button
              type="submit"
              disabled={videoImporting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] px-5 py-2 text-sm font-medium text-white hover:opacity-90 whitespace-nowrap cursor-pointer"
            >
              {videoImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Importar vídeo</span>
            </button>
          </form>

          {videoError && <p className="text-sm text-red-600 dark:text-red-400">{videoError}</p>}

          {/* Playlists toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVideoPlaylistFilter('todas')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  videoPlaylistFilter === 'todas'
                    ? 'bg-[#101827] dark:bg-white text-white dark:text-[#101827]'
                    : 'bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Todas as listas
              </button>
              {playlists.map((pl) => (
                <button
                  key={pl}
                  type="button"
                  onClick={() => setVideoPlaylistFilter(pl)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    videoPlaylistFilter === pl
                      ? 'bg-[#101827] dark:bg-white text-white dark:text-[#101827]'
                      : 'bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pl}
                </button>
              ))}
            </div>

            {showPlaylistInput ? (
              <form onSubmit={handleCreatePlaylist} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="Nome da lista"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-1.5 text-xs text-[#101827] dark:text-white"
                />
                <button type="submit" className="rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-medium text-white cursor-pointer">
                  Criar
                </button>
                <button
                  type="button"
                  onClick={() => setShowPlaylistInput(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowPlaylistInput(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#101827] dark:hover:text-white cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Nova lista</span>
              </button>
            )}
          </div>

          {visibleVideos.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-14 text-center">
              <Youtube className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-[#101827] dark:text-white">Nenhum vídeo guardado</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Cola qualquer link do YouTube para importar automaticamente o título e a miniatura original.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleVideos.map((v) => (
                <article
                  key={v.id}
                  className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 overflow-hidden flex flex-col"
                >
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative aspect-video w-full bg-slate-900 overflow-hidden block group"
                  >
                    <SafeImage
                      src={v.thumbnailUrl}
                      alt={v.title}
                      fallbackType="video"
                      fallbackTitle={v.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                      <ExternalLink className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </a>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {v.playlist} · {v.channel}
                        {v.watched && <span className="text-[#16A34A] font-medium"> · Assistido</span>}
                      </p>
                      <h3 className="mt-1 font-display text-sm font-semibold text-[#101827] dark:text-white line-clamp-2">
                        {v.title}
                      </h3>
                      {v.notes && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{v.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-700/70">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveVideos(
                            videos.map((item) =>
                              item.id === v.id
                                ? { ...item, watched: !item.watched, watchedAt: !item.watched ? new Date().toISOString() : undefined }
                                : item
                            )
                          )
                        }
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                          v.watched
                            ? 'bg-[#16A34A]/15 text-[#16A34A]'
                            : 'bg-[#101827] dark:bg-slate-700 text-white hover:opacity-90'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{v.watched ? 'Assistido' : 'Marcar assistido'}</span>
                      </button>
                      <button
                        type="button"
                        title="Agendar sessão de aprendizagem na rotina"
                        onClick={() =>
                          onScheduleActivity({
                            title: `Estudar vídeo: ${v.title}`,
                            category: v.area,
                            description: `Canal: ${v.channel} · ${v.url}`,
                            notes: v.notes,
                            date: toDateStr(),
                            startTime: '19:00',
                            endTime: '20:00',
                          })
                        }
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#16A34A] cursor-pointer"
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Editar notas e lista"
                        onClick={() => {
                          setEditingVideo(v);
                          setVCategory(v.category);
                          setVPlaylist(v.playlist);
                          setVArea(v.area);
                          setVNotes(v.notes);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#101827] dark:hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Eliminar"
                        onClick={() =>
                          onRequestDelete('Eliminar vídeo', `Remover "${v.title}" da biblioteca?`, () =>
                            onSaveVideos(videos.filter((item) => item.id !== v.id))
                          )
                        }
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QUICK GUIDED WORKOUTS TAB */}
      {tab === 'exercicios' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center shrink-0">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">
                  Treinos rápidos e guiados
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Escolhe uma sessão curta de 8 a 20 minutos com temporizador passo a passo. Podes iniciar agora ou agendar com alarme musical.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {QUICK_WORKOUTS.map((wk) => {
              const photo =
                wk.imageKey === 'fisico'
                  ? profileImages.fisico
                  : wk.imageKey === 'fitnessAlt'
                  ? profileImages.fitnessAlt
                  : profileImages.running;
              return (
                <article
                  key={wk.id}
                  className="rounded-2xl overflow-hidden bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 flex flex-col"
                >
                  <div className="relative aspect-[4/3] w-full bg-slate-900 overflow-hidden">
                    <SafeImage
                      src={photo}
                      alt={wk.title}
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101827]/90 via-[#101827]/25 to-transparent" />
                    <div className="absolute bottom-3.5 left-4 right-4">
                      <p className="text-[11px] font-mono text-[#4ADE80] tabular-nums inline-flex items-center gap-1.5">
                        <Clock className="w-3 h-3" />
                        <span>
                          {wk.durationMin} min · {wk.location} · {wk.level}
                        </span>
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-bold text-white leading-tight">
                        {wk.title}
                      </h3>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {wk.description}
                      </p>
                      <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                        {wk.exercises.slice(0, 3).map((ex, idx) => (
                          <li key={idx} className="flex items-center justify-between gap-2">
                            <span className="truncate">· {ex.name}</span>
                            <span className="font-mono text-[11px] tabular-nums shrink-0">{ex.durationSec}s</span>
                          </li>
                        ))}
                        {wk.exercises.length > 3 && (
                          <li className="text-[11px] text-slate-400 font-mono">
                            +{wk.exercises.length - 3} exercícios incluídos
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/70">
                      <button
                        type="button"
                        onClick={() => onStartWorkout(wk)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Iniciar agora</span>
                      </button>
                      <button
                        type="button"
                        title="Agendar treino com alarme"
                        onClick={() =>
                          onScheduleActivity({
                            title: wk.title,
                            category: 'fisico',
                            description: wk.description,
                            date: toDateStr(),
                            startTime: '07:30',
                            endTime: '08:00',
                            alarmEnabled: true,
                            alarmSound: true,
                            alarmTone: 'treino',
                            alarmMessage: `Hora do teu treino: ${wk.title} (${wk.durationMin} min)!`,
                            attachment: {
                              type: 'workout',
                              workoutId: wk.id,
                              workoutTitle: wk.title,
                              workoutDurationMin: wk.durationMin,
                              workoutSummary: wk.exercises.slice(0, 3).map((e) => e.name).join(' · '),
                            },
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>Agendar</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 PERSONAL DEVELOPMENT AREAS TAB */}
      {tab === 'areas' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {areasOrder.map((areaKey) => {
              const cfg = AREA_CONFIG[areaKey];
              const areaActivities = activities.filter((a) => a.category === areaKey);
              const doneActivities = areaActivities.filter((a) => a.completed).length;
              const areaGoals = goals.filter((g) => g.area === areaKey);
              const areaHabits = habits.filter((h) => h.area === areaKey);
              const areaBooks = books.filter((b) => b.area === areaKey);
              const areaVideos = videos.filter((v) => v.area === areaKey);
              const completionPct =
                areaActivities.length > 0 ? Math.round((doneActivities / areaActivities.length) * 100) : 0;

              return (
                <article
                  key={areaKey}
                  className="rounded-2xl overflow-hidden bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 flex flex-col"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                    <SafeImage src={profileImages.areaImage(areaKey)} alt={cfg.label} className="w-full h-full object-cover object-top" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101827]/90 via-[#101827]/30 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5">
                      <h2 className="font-display text-xl font-bold text-white">{cfg.label}</h2>
                      <p className="text-xs text-slate-200 mt-0.5">{cfg.subtitle}</p>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-slate-500 dark:text-slate-400">Taxa de execução em atividades</span>
                        <span className="font-mono tabular-nums font-semibold text-[#16A34A]">{completionPct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                        <div className="h-full rounded-full bg-[#16A34A]" style={{ width: `${completionPct}%` }} />
                      </div>

                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center pt-3 border-t border-slate-100 dark:border-slate-700/70">
                        <div>
                          <p className="font-display text-lg font-bold tabular-nums text-[#101827] dark:text-white">
                            {areaActivities.length}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Atividades</p>
                        </div>
                        <div>
                          <p className="font-display text-lg font-bold tabular-nums text-[#101827] dark:text-white">
                            {areaGoals.length}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Metas</p>
                        </div>
                        <div>
                          <p className="font-display text-lg font-bold tabular-nums text-[#101827] dark:text-white">
                            {areaHabits.length}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Hábitos</p>
                        </div>
                        <div>
                          <p className="font-display text-lg font-bold tabular-nums text-[#101827] dark:text-white">
                            {areaBooks.length + areaVideos.length}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Recursos</p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onScheduleActivity({
                          category: areaKey,
                          title: '',
                          date: toDateStr(),
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 py-2 text-xs font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Agendar atividade {cfg.label.toLowerCase()}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Realistic Photography Inspiration Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="relative rounded-2xl overflow-hidden bg-[#101827] aspect-[4/3] flex items-end">
              <SafeImage
                src={profileImages.fitnessAlt}
                alt="Treino funcional e força num estúdio moderno"
                className="absolute inset-0 w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101827]/90 via-[#101827]/35 to-transparent" />
              <div className="relative z-10 p-6">
                <p className="text-xs font-medium text-slate-300">Treino funcional & força</p>
                <h3 className="mt-1 font-display text-lg font-bold text-white">
                  Constância física transforma a tua energia diária
                </h3>
              </div>
            </div>
            <div className="relative rounded-2xl overflow-hidden bg-[#101827] aspect-[4/3] flex items-end">
              <SafeImage
                src={profileImages.studyAlt}
                alt="Sessão focada de estudo com portátil e caderno"
                className="absolute inset-0 w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101827]/90 via-[#101827]/35 to-transparent" />
              <div className="relative z-10 p-6">
                <p className="text-xs font-medium text-slate-300">Aprendizagem profunda</p>
                <h3 className="mt-1 font-display text-lg font-bold text-white">
                  Reserva blocos diários sem distrações
                </h3>
              </div>
            </div>
          </div>

          {/* Dedicated Outdoor Running Editorial Banner */}
          <div className="relative rounded-2xl overflow-hidden bg-[#101827] min-h-[220px] sm:aspect-[21/8] flex items-center">
            <SafeImage
              src={profileImages.running}
              alt="Corrida ao ar livre ao nascer do sol"
              className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#101827]/92 via-[#101827]/68 to-transparent" />
            <div className="relative z-10 p-6 sm:p-8 max-w-xl">
              <p className="text-xs font-medium text-slate-300">Consistência física</p>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                Reserva tempo para movimento e recuperação
              </h3>
              <p className="mt-1 text-sm text-slate-200">
                Regista treinos, caminhadas e corridas na tua rotina para acompanhar a evolução mensal nos relatórios.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Book Create/Edit Modal */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto" onClick={() => setBookModalOpen(false)}>
          <div
            className="w-full max-w-lg rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-[#101827] dark:text-white">
                {editingBook ? 'Editar livro' : 'Adicionar livro'}
              </h3>
              <button type="button" onClick={() => setBookModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBook} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Título</label>
                <input required type="text" value={bTitle} onChange={(e) => setBTitle(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Autor</label>
                  <input type="text" value={bAuthor} onChange={(e) => setBAuthor(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Estado</label>
                  <select value={bStatus} onChange={(e) => setBStatus(e.target.value as Book['status'])} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white">
                    <option value="quero_ler">Quero ler</option>
                    <option value="a_ler">A ler</option>
                    <option value="concluido">Concluído</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Total págs.</label>
                  <input type="number" min={1} value={bTotal} onChange={(e) => setBTotal(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Pág. atual</label>
                  <input type="number" min={0} value={bCurrent} onChange={(e) => setBCurrent(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Meta/dia</label>
                  <input type="number" min={1} value={bDaily} onChange={(e) => setBDaily(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">URL da capa (opcional)</label>
                <input type="url" value={bCover} onChange={(e) => setBCover(e.target.value)} placeholder="https://..." className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Área</label>
                <select value={bArea} onChange={(e) => setBArea(e.target.value as LifeArea)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white">
                  {(Object.keys(AREA_CONFIG) as LifeArea[]).map((k) => (
                    <option key={k} value={k}>
                      {AREA_CONFIG[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Descrição</label>
                <textarea rows={2} value={bDesc} onChange={(e) => setBDesc(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setBookModalOpen(false)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-5 py-2 text-sm font-medium text-white cursor-pointer">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reading Log Modal */}
      {logBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setLogBook(null)}>
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-base font-semibold text-[#101827] dark:text-white">Registar progresso</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{logBook.title}</p>
            <form onSubmit={handleLogReading} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Em que página ficaste? (de {logBook.totalPages})
                </label>
                <input
                  type="number"
                  min={0}
                  max={logBook.totalPages}
                  value={logToPage}
                  onChange={(e) => setLogToPage(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Nota (opcional)</label>
                <input
                  type="text"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="Ideia principal do capítulo"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setLogBook(null)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-medium text-white cursor-pointer">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Video Edit Modal */}
      {editingVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setEditingVideo(null)}>
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-base font-semibold text-[#101827] dark:text-white mb-1">Organizar vídeo</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">{editingVideo.title}</p>
            <form onSubmit={handleSaveVideoEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Lista</label>
                  <select value={vPlaylist} onChange={(e) => setVPlaylist(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white">
                    {playlists.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Área</label>
                  <select value={vArea} onChange={(e) => setVArea(e.target.value as LifeArea)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white">
                    {(Object.keys(AREA_CONFIG) as LifeArea[]).map((k) => (
                      <option key={k} value={k}>
                        {AREA_CONFIG[k].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Categoria</label>
                <input type="text" value={vCategory} onChange={(e) => setVCategory(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Notas de aprendizagem</label>
                <textarea rows={3} value={vNotes} onChange={(e) => setVNotes(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditingVideo(null)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-medium text-white cursor-pointer">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
