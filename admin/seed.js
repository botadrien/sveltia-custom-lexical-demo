/**
 * The test-repo backend stores entries in the OPFS directory `sveltia-cms-test`, which is
 * shared by every demo site on the same origin (e.g. the DSFR demo on botadrien.github.io).
 * The CMS only seeds the repository when that directory doesn't exist yet, so on a browser
 * that already ran another demo, this demo's seed files would be missing and the collection
 * would appear empty. This helper writes the missing seed files — into this demo's own
 * collection folder, so it never collides with another demo's files — before `CMS.init()`.
 */
const SEED_FILES = ['pages/home.md', 'pages/plain.md'];
const OPFS_REPO_DIR = 'sveltia-cms-test';

export const ensureSeed = async () => {
  try {
    const root = await navigator.storage.getDirectory();
    let repo;
    try {
      repo = await root.getDirectoryHandle(OPFS_REPO_DIR);
    } catch {
      // No repository yet: the CMS's own seed mechanism (the `cms-seed-url` link) will copy
      // the manifest files on sign-in
      return;
    }
    for (const path of SEED_FILES) {
      const segments = path.split('/');
      let dir = repo;
      for (const segment of segments.slice(0, -1)) {
        try {
          dir = await dir.getDirectoryHandle(segment);
        } catch {
          dir = await dir.getDirectoryHandle(segment, { create: true });
        }
      }
      const fileName = segments.at(-1);
      try {
        await dir.getFileHandle(fileName);
        continue; // already there (edited or seeded): leave it untouched
      } catch {
        // missing: fetch the seed file and write it
      }
      const response = await fetch(`${import.meta.env.BASE_URL}seed/${path}`);
      if (!response.ok) continue;
      const file = await dir.getFileHandle(fileName, { create: true });
      const writable = await file.createWritable();
      await writable.write(await response.blob());
      await writable.close();
    }
  } catch (error) {
    // Never block the editor on a seed issue
    console.warn('Seed check failed, continuing anyway:', error);
  }
};
