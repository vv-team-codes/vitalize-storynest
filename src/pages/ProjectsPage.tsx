import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  BookText,
  Copy,
  Download,
  Film,
  MessageSquareMore,
  MoreVertical,
  Music,
  Plus,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ImageNotReady } from '../components/common/ImageProcessing';
import { Modal } from '../components/common/Modal';
import { useEkiddy } from '../context/EkiddyContext';
import { downloadTextFile } from '../engines/mediaEngine';
import { DREAM_JOBS, dreamBookFileName } from '../data/dreamJobs';
import { buildDreamJobPdf } from '../engines/dreamJobPdf';
import { HdImageDownloads } from '../components/common/HdImageDownloads';
import { heroThemePdfBlob } from '../engines/heroThemeProject';
import { completeFilmJob, getFilmJob, listFilmJobs, type FilmJobData, type FilmJobSummary } from '../engines/filmJobApi';
import { finishFilmJob } from '../engines/film/jobFinisher';
import type { AnimationScene, EkiddyProject, ProjectStatus, ProjectType } from '../types/ekiddy';

type SectionTab = 'all' | 'recent' | 'draft' | 'completed';

export const ProjectsPage: React.FC = () => {
  const {
    projects,
    navigate,
    openProjectInStudio,
    deleteProject,
    duplicateProject,
    toggleShareToLibrary,
    setReaderProject,
    saveProject,
    pushToast,
    user,
  } = useEkiddy();

  // Background film jobs (Video Studio): jobs still filming show a
  // status line; jobs whose scenes are all filmed get a "Finish
  // film" button that joins the movie here and saves it as a project.
  const [bgReadyJobs, setBgReadyJobs] = useState<FilmJobData[]>([]);
  const [bgActiveJobs, setBgActiveJobs] = useState<FilmJobSummary[]>([]);
  const [finishingJobId, setFinishingJobId] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const summaries = await listFilmJobs(user.name).catch(() => [] as FilmJobSummary[]);
      if (cancelled) return;
      setBgActiveJobs(summaries.filter((j) => j.status === 'queued' || j.status === 'working'));
      const full: FilmJobData[] = [];
      for (const s of summaries.filter((j) => j.status === 'assets-ready')) {
        const job = await getFilmJob(s.id, user.name).catch(() => null);
        if (job) full.push(job);
      }
      if (!cancelled) setBgReadyJobs(full);
    })();
    return () => { cancelled = true; };
  }, [user.name]);

  const handleFinishBgJob = async (job: FilmJobData) => {
    setFinishingJobId(job.id);
    try {
      const out = await finishFilmJob(job);
      const now = new Date().toISOString();
      const projScenes: AnimationScene[] = job.scenes.map((s, i) => ({
        id: `cine-scene-${i + 1}`, index: i + 1, title: `Scene ${i + 1}`,
        dialogue: s.dialogueText || '', narration: s.narrationText || '',
        visualPrompt: '', durationSec: s.durationSec, motion: 'Run', seed: (i + 1) * 131,
      }));
      saveProject({
        id: `filmjob-${job.id}`, type: 'animation', title: job.title,
        idea: `${job.title} — cinematic film`, status: 'completed', sharedToLibrary: false,
        createdAt: now, updatedAt: now, aspectRatio: '9:16', quality: '720p',
        scenes: projScenes,
        film: { video: out.blob, extension: out.extension, srt: out.srt, madeAt: now },
      });
      await completeFilmJob(job.id, user.name).catch(() => undefined);
      setBgReadyJobs((prev) => prev.filter((j) => j.id !== job.id));
      pushToast({ type: 'success', title: 'Your film is ready!', description: `"${job.title}" was joined and saved to My Creations.` });
    } catch {
      pushToast({ type: 'error', title: 'Could not finish the film', description: 'Please try again in a little while.' });
    } finally {
      setFinishingJobId(null);
    }
  };

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ProjectType>('all');
  const [sectionTab, setSectionTab] = useState<SectionTab>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...projects].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    return sorted.filter((p) => {
      const matchType = typeFilter === 'all' || p.type === typeFilter;
      const matchStatus =
        sectionTab === 'all' ||
        sectionTab === 'recent' ||
        (sectionTab === 'draft' && p.status === 'draft') ||
        (sectionTab === 'completed' && p.status === 'completed');
      const matchQuery = !q || p.title.toLowerCase().includes(q) || p.idea.toLowerCase().includes(q);
      return matchType && matchStatus && matchQuery;
    });
  }, [projects, query, typeFilter, sectionTab]);

  const countByStatus = (status: ProjectStatus) => projects.filter((p) => p.status === status).length;

  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);
  const saveBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const handleDownloadHeroThemePdf = async (p: EkiddyProject) => {
    if (!p.heroTheme || !p.characterUploadDataUrl) return;
    setPdfBusyId(p.id);
    try {
      const { blob, name } = await heroThemePdfBlob(p.heroTheme, p.characterUploadDataUrl);
      saveBlob(blob, name);
    } finally {
      setPdfBusyId(null);
    }
  };
  const filmName = (p: EkiddyProject) => `${p.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ekiddy-film'}.${p.film?.extension || 'webm'}`;

  const handleDownloadDreamPdf = async (p: EkiddyProject) => {
    if (!p.dreamJob) return;
    const job = DREAM_JOBS.find((j) => j.id === p.dreamJob?.jobId);
    const storyPages = p.dreamJob.storyPages ?? 10;
    const images: string[] = Array(storyPages).fill('');
    for (const pg of p.pages || []) {
      if (pg.pageNumber >= 1 && pg.pageNumber <= storyPages && pg.illustrationSvgDataUrl) {
        images[pg.pageNumber - 1] = pg.illustrationSvgDataUrl;
      }
    }
    if (!job || images.some((img) => !img)) return;
    const blob = await buildDreamJobPdf(job, p.dreamJob.childName, p.dreamJob.gender, images, { coverImage: p.dreamJob.coverImageDataUrl, backCoverImage: p.dreamJob.backCoverImageDataUrl }, { storyPages, pathId: p.dreamJob.pathId, pathIdea: p.dreamJob.pathIdea });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = dreamBookFileName(p.dreamJob.childName);
    a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 120000);
  };

  const handleExportProject = (p: EkiddyProject) => {
    downloadTextFile(
      `${p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
      JSON.stringify(p, null, 2),
      'application/json'
    );
    setOpenMenuId(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* Quick Create Bar */}
      <section className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <div>
          <h2 className="section-title">Create Something New</h2>
          <p className="section-subtitle">Start any project type and return to it anytime.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('book')}>
            <Plus size={14} /> Picture Book
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('animation')}>
            <Plus size={14} /> Animation
          </button>
        </div>
      </section>

      {/* Search, Category Filter & Recent / Draft / Completed Tabs */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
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
              aria-label="Search projects"
              className="input"
              style={{ paddingLeft: '2.4rem' }}
              placeholder="Search projects by title or idea..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by category"
            className="select"
            style={{ width: 'auto', minWidth: 165 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ProjectType)}
          >
            <option value="all">All categories ({projects.length})</option>
            <option value="story">Stories</option>
            <option value="book">Picture Books</option>
            <option value="animation">Animations</option>
            <option value="music">Music Videos</option>
            <option value="comic">Comics</option>
          </select>
        </div>

        <div className="tabs-bar" role="tablist">
          {(
            [
              { id: 'all', label: `All (${projects.length})` },
              { id: 'recent', label: 'Recent' },
              { id: 'draft', label: `Drafts (${countByStatus('draft')})` },
              { id: 'completed', label: `Completed (${countByStatus('completed')})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={sectionTab === t.id}
              className={`tab-btn ${sectionTab === t.id ? 'active' : ''}`}
              onClick={() => setSectionTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Background film jobs */}
      {(bgReadyJobs.length > 0 || bgActiveJobs.length > 0) && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <div>
            <h2 className="section-title">Background films</h2>
            <p className="section-subtitle">Films being made on the server from the Video Studio — no tab needs to stay open.</p>
          </div>
          {bgActiveJobs.map((j) => (
            <div key={j.id} style={{ fontSize: '0.88rem' }}>
              <strong>{j.title}</strong> — filming in the background ({j.doneScenes}/{j.scenes} scenes done · {Math.round((j.doneScenes / j.scenes) * 100)}%). It will appear here when ready to finish.
            </div>
          ))}
          {bgReadyJobs.map((job) => (
            <div key={job.id} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.88rem' }}><strong>{job.title}</strong> — all scenes filmed.</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={finishingJobId === job.id}
                onClick={() => void handleFinishBgJob(job)}
              >
                {finishingJobId === job.id ? 'Joining…' : 'Finish film'}
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Project Grid */}
      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet — create your first one"
          description="Every story, dream job story book, animation, song, and comic you create is saved here under your username in this browser."
          action={
            <button type="button" className="btn btn-primary" onClick={() => navigate('book')}>
              <BookOpen size={17} />
              Create a Picture Book
            </button>
          }
          secondaryAction={
            <button type="button" className="btn btn-outline" onClick={() => navigate('book')}>
              <BookText size={17} />
              Make a Picture Book
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No projects match this filter"
          description="Try switching to All or clearing your search query."
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setQuery('');
                setTypeFilter('all');
                setSectionTab('all');
              }}
            >
              Show All Projects
            </button>
          }
        />
      ) : (
        <div className="grid-auto-cards">
          {filtered.map((proj) => {
            const thumb = proj.heroTheme?.images.cover || proj.superhero?.coverImageDataUrl || proj.dreamJob?.coverImageDataUrl || proj.pages?.[0]?.illustrationSvgDataUrl;

            const TypeIcon =
              proj.type === 'book'
                ? BookOpen
                : proj.type === 'animation'
                  ? Film
                  : proj.type === 'music'
                    ? Music
                    : proj.type === 'comic'
                      ? MessageSquareMore
                      : BookText;

            return (
              <article
                key={proj.id}
                className="card card-interactive"
                style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}
              >
                {thumb ? (
                  <img
                    src={thumb}
                    alt={proj.title}
                    style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                  />
                ) : (
                  <ImageNotReady aspectRatio="16 / 10" note="Picture not ready yet." />
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <span className="badge badge-primary">
                      <TypeIcon size={12} />
                      {proj.type}
                    </span>
                    <span className={`badge ${proj.status === 'completed' ? 'badge-success' : 'badge-yellow'}`}>
                      {proj.status}
                    </span>
                  </div>

                  <div style={{ position: 'relative' }}>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 34, height: 34, minHeight: 34 }}
                      aria-label={`Actions for ${proj.title}`}
                      onClick={() => setOpenMenuId((cur) => (cur === proj.id ? null : proj.id))}
                    >
                      <MoreVertical size={16} />
                    </button>

                    {openMenuId === proj.id && (
                      <div
                        className="card"
                        style={{
                          position: 'absolute',
                          right: 0,
                          top: 'calc(100% + 0.35rem)',
                          width: 190,
                          padding: '0.45rem',
                          zIndex: 25,
                          boxShadow: 'var(--shadow-lg)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.25rem',
                        }}
                      >
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ justifyContent: 'flex-start' }}
                          onClick={() => {
                            duplicateProject(proj.id);
                            setOpenMenuId(null);
                          }}
                        >
                          <Copy size={14} /> Duplicate
                        </button>
                        {(proj.type === 'book' || proj.type === 'story') && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ justifyContent: 'flex-start' }}
                            onClick={() => {
                              toggleShareToLibrary(proj.id);
                              setOpenMenuId(null);
                            }}
                          >
                            <Share2 size={14} /> {proj.sharedToLibrary ? 'Unshare Library' : 'Share to Library'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ justifyContent: 'flex-start' }}
                          onClick={() => handleExportProject(proj)}
                        >
                          <Download size={14} /> Export JSON
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ justifyContent: 'flex-start', color: 'var(--color-danger)' }}
                          onClick={() => {
                            setConfirmDeleteId(proj.id);
                            setOpenMenuId(null);
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <h3 style={{ fontSize: '1.03rem', fontWeight: 800 }}>{proj.title}</h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', flex: 1 }}>
                  {proj.idea || 'Saved project'}
                </p>

                <div style={{ fontSize: '0.74rem', color: 'var(--color-text-secondary)' }}>
                  Updated {new Date(proj.updatedAt).toLocaleDateString()}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => openProjectInStudio(proj)}
                  >
                    Open Studio
                  </button>
                  {proj.pages && proj.pages.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setReaderProject(proj)}
                    >
                      Read
                    </button>
                  )}
                  {proj.heroTheme && proj.status === 'completed' && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={pdfBusyId === proj.id}
                      onClick={() => void handleDownloadHeroThemePdf(proj)}
                    >
                      {pdfBusyId === proj.id ? 'Making PDF...' : 'HD PDF'}
                    </button>
                  )}
                  {proj.film?.video && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => saveBlob(proj.film!.video, filmName(proj))}
                    >
                      Film
                    </button>
                  )}
                  {proj.dreamJob && proj.status === 'completed' && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => void handleDownloadDreamPdf(proj)}
                    >
                      PDF
                    </button>
                  )}
                </div>
                {(proj.superhero?.ultraHdImages?.some(Boolean) || proj.dreamJob?.ultraHdImages?.some(Boolean)) && (
                  <HdImageDownloads
                    compact
                    images={proj.superhero?.ultraHdImages || proj.dreamJob?.ultraHdImages || []}
                    childName={proj.superhero?.childName || proj.dreamJob?.childName || proj.title}
                    storyboardImage={proj.superhero?.storyboardSheets?.[0] || proj.dreamJob?.storyboardSheets?.[0] || null}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Delete Project?"
        subtitle="This removes the project permanently from browser storage."
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          <button type="button" className="btn btn-outline" onClick={() => setConfirmDeleteId(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              if (confirmDeleteId) deleteProject(confirmDeleteId);
              setConfirmDeleteId(null);
            }}
          >
            Delete Project
          </button>
        </div>
      </Modal>
    </div>
  );
};
