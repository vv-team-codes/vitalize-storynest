import { describe, it, expect } from 'vitest';
import {
  createProjectStore,
  mergeProjects,
  projectsForOwner,
  stampProjectOwner,
  type ProjectStoreAdapter,
} from '../src/engines/projectStore';
import { buildDreamJobProject } from '../src/engines/dreamJobProject';
import { DREAM_JOBS } from '../src/data/dreamJobs';
import type { EkiddyProject } from '../src/types/ekiddy';

function memoryAdapter(): ProjectStoreAdapter & { rows: Map<string, EkiddyProject> } {
  const rows = new Map<string, EkiddyProject>();
  return {
    rows,
    async put(project) {
      rows.set(project.id, project);
    },
    async list(owner) {
      return [...rows.values()].filter((p) => p.ownerUsername === owner);
    },
    async remove(id) {
      rows.delete(id);
    },
    async clearOwner(owner) {
      for (const [id, p] of rows) if (p.ownerUsername === owner) rows.delete(id);
    },
  };
}

const baseProject = (id: string, title: string): EkiddyProject => ({
  id,
  type: 'story',
  title,
  idea: 'idea',
  status: 'completed',
  sharedToLibrary: false,
  createdAt: '2026-12-15T00:00:00.000Z',
  updatedAt: '2026-12-15T00:00:00.000Z',
});

describe('My Creations per-username saving', () => {
  it('saves under the logged-in username and lists only that username', async () => {
    const store = createProjectStore(memoryAdapter());
    await store.save('Vijay', baseProject('a', 'Vijay book'));
    await store.save('ajay', baseProject('b', 'Ajay book'));

    expect((await store.list('vijay')).map((p) => p.title)).toEqual(['Vijay book']);
    expect((await store.list('AJAY')).map((p) => p.title)).toEqual(['Ajay book']);
    expect(await store.list('someone-else')).toEqual([]);
  });

  it('updates in place, deletes, and clears only the owner', async () => {
    const store = createProjectStore(memoryAdapter());
    await store.save('vijay', baseProject('a', 'First'));
    await store.save('vijay', { ...baseProject('a', 'First updated'), updatedAt: '2026-12-15T01:00:00.000Z' });
    await store.save('ajay', baseProject('b', 'Ajay book'));

    expect(await store.list('vijay')).toHaveLength(1);
    expect((await store.list('vijay'))[0].title).toBe('First updated');

    await store.remove('a');
    expect(await store.list('vijay')).toEqual([]);
    expect(await store.list('ajay')).toHaveLength(1);

    await store.clear('ajay');
    expect(await store.list('ajay')).toEqual([]);
  });

  it('stamps, filters and merges without duplicates', () => {
    const stamped = stampProjectOwner(baseProject('a', 'A'), '  Vijay ');
    expect(stamped.ownerUsername).toBe('vijay');
    expect(projectsForOwner([stamped, baseProject('b', 'B')], 'vijay')).toHaveLength(1);
    expect(mergeProjects([stamped], [{ ...stamped, title: 'A2' }])).toHaveLength(1);
    expect(mergeProjects([stamped], [{ ...stamped, title: 'A2' }])[0].title).toBe('A2');
  });

  it('builds a completed Dream Job project with 10 story pages + own covers', async () => {
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    const project = buildDreamJobProject({
      id: 'dream-1',
      job: doctor,
      childName: 'Vijay',
      gender: 'boy',
      photo: 'data:image/jpeg;base64,photo',
      images: Array(10).fill('data:image/jpeg;base64,page'),
      coverImage: 'data:image/jpeg;base64,front-cover',
      backCoverImage: 'data:image/jpeg;base64,back-cover',
      createdAt: '2026-12-15T00:00:00.000Z',
      updatedAt: '2026-12-15T00:10:00.000Z',
    });
    expect(project.status).toBe('completed');
    expect(project.title).toContain('Vijay');
    expect(project.dreamJob).toEqual({
      jobId: 'doctor',
      jobTitle: 'Doctor',
      childName: 'Vijay',
      gender: 'boy',
      coverImageDataUrl: 'data:image/jpeg;base64,front-cover',
      backCoverImageDataUrl: 'data:image/jpeg;base64,back-cover',
    });
    expect(project.pages).toHaveLength(10);
    expect(project.pages?.[8].text).toContain('Doctor');

    const store = createProjectStore(memoryAdapter());
    await store.save('vijay', project);
    const listed = await store.list('vijay');
    expect(listed).toHaveLength(1);
    expect(listed[0].pages).toHaveLength(10);
  });
});
