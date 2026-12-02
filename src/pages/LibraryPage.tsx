import React, { useMemo, useState } from 'react';
import { BookOpen, Search, Sparkles } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ImageNotReady } from '../components/common/ImageProcessing';
import { useEkiddy } from '../context/EkiddyContext';
import { SAMPLE_LIBRARY_BOOKS, STORY_GENRES } from '../data/presets';
import type { EkiddyProject } from '../types/ekiddy';

export const LibraryPage: React.FC = () => {
  const { projects, saveProject, setReaderProject, navigate, pushToast } = useEkiddy();
  const [query, setQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState<string>('All');

  const sharedBooks = useMemo(
    () => projects.filter((p) => p.sharedToLibrary && (p.pages?.length || p.chapters?.length)),
    [projects]
  );

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sharedBooks.filter((b) => {
      const matchesGenre = genreFilter === 'All' || b.genre === genreFilter;
      const matchesQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.idea.toLowerCase().includes(q) ||
        (b.heroName || '').toLowerCase().includes(q);
      return matchesGenre && matchesQuery;
    });
  }, [sharedBooks, query, genreFilter]);

  const handleLoadSamples = () => {
    SAMPLE_LIBRARY_BOOKS.forEach((sample) => saveProject(sample));
    pushToast({
      type: 'success',
      title: 'Sample storybooks added!',
      description: 'Click any cover to open the fullscreen storybook reader.',
    });
  };

  const handleOpenBook = (book: EkiddyProject) => {
    if (book.pages && book.pages.length > 0) {
      setReaderProject(book);
    } else if (book.chapters && book.chapters.length > 0) {
      const adapted: EkiddyProject = {
        ...book,
        pages: book.chapters.map((c) => ({
          id: c.id,
          pageNumber: c.number,
          title: c.title,
          text: c.text,
          illustrationPrompt: book.idea,
          seed: c.number * 73,
        })),
      };
      setReaderProject(adapted);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* Filter & Search Bar */}
      <div
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 0 }}>
          <Search
            size={17}
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-secondary)',
            }}
          />
          <input
            aria-label="Search library books"
            className="input"
            style={{ paddingLeft: '2.4rem' }}
            placeholder="Search storybooks by title, hero, or idea..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
          <select
            aria-label="Filter by genre"
            className="select"
            style={{ width: 'auto', minWidth: 150 }}
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
          >
            <option value="All">All genres</option>
            {STORY_GENRES.map((g) => (
              <option key={g.genre} value={g.genre}>
                {g.genre}
              </option>
            ))}
          </select>

          <button type="button" className="btn btn-outline btn-sm" onClick={handleLoadSamples}>
            <Sparkles size={15} />
            Load Sample Books
          </button>
        </div>
      </div>

      {sharedBooks.length === 0 ? (
        <EmptyState
          title="Storybook Library is empty"
          description="Books shared from Picture Book Studio appear here for cozy reading. Create a book and tap 'Share to Library', or load our two sample storybooks to try the reader."
          action={
            <button type="button" className="btn btn-primary" onClick={() => navigate('book')}>
              <BookOpen size={17} />
              Open Picture Book Studio
            </button>
          }
          secondaryAction={
            <button type="button" className="btn btn-outline" onClick={handleLoadSamples}>
              <Sparkles size={17} />
              Try Sample Storybooks
            </button>
          }
        />
      ) : filteredBooks.length === 0 ? (
        <EmptyState
          title="No matching storybooks"
          description="Try clearing your search or selecting All genres."
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setQuery('');
                setGenreFilter('All');
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid-auto-cards">
          {filteredBooks.map((book) => {
            const cover = book.pages?.[0]?.illustrationSvgDataUrl;

            return (
              <article
                key={book.id}
                className="card card-interactive"
                style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
              >
                <div style={{ position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  {cover ? (
                    <img
                      src={cover}
                      alt={book.title}
                      style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }}
                    />
                  ) : (
                    <ImageNotReady aspectRatio="4 / 3" note="Cover picture not ready yet." />
                  )}
                  <span
                    className="badge badge-primary"
                    style={{
                      position: 'absolute',
                      bottom: 10,
                      left: 10,
                      background: 'rgba(255,255,255,0.92)',
                    }}
                  >
                    {book.pages?.length || book.chapters?.length || 0} pages
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {book.genre && <span className="badge badge-coral">{book.genre}</span>}
                  {book.artStyle && <span className="badge badge-neutral">{book.artStyle}</span>}
                </div>

                <h3 style={{ fontSize: '1.08rem', fontWeight: 800 }}>{book.title}</h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', flex: 1 }}>
                  {book.idea}
                </p>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleOpenBook(book)}
                >
                  <BookOpen size={15} />
                  Read Storybook
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
