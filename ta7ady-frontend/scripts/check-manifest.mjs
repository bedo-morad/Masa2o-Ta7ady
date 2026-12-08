#!/usr/bin/env node
/**
 * Verifies the PWA manifest and icons in the built app.
 *
 * The static host rewrites every unknown path to index.html with a 200, so a
 * broken manifest URL cannot be detected by checking status codes alone. This
 * script inspects the files on disk instead: run `npx ng build` first, then
 * `node scripts/check-manifest.mjs`.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const buildDir = path.resolve(scriptDir, '..', 'dist', 'ta7ady-frontend', 'browser');

const REQUIRED_THEME_COLOR = '#0b1220';
const REQUIRED_DISPLAY_MODES = [
  'fullscreen',
  'minimal-ui',
  'standalone',
  'window-controls-overlay',
];
const REQUIRED_ICON_SIZES = ['192x192', '512x512'];

const failures = [];
const fail = (message) => failures.push(message);
const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';
const relativeToBuild = (file) => path.relative(buildDir, file);

const ATTRIBUTE_PATTERN = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** Parses the attributes of a single HTML tag into a lowercase-keyed object. */
const parseAttributes = (tag) => {
  const attributes = {};
  const body = tag.replace(/^<\s*[a-z][^\s/>]*/i, '').replace(/\/?>\s*$/, '');
  for (const match of body.matchAll(ATTRIBUTE_PATTERN)) {
    const [, name, doubleQuoted, singleQuoted, unquoted] = match;
    attributes[name.toLowerCase()] = doubleQuoted ?? singleQuoted ?? unquoted ?? '';
  }
  return attributes;
};

const findTags = (html, tagName) =>
  [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'gi'))].map((match) =>
    parseAttributes(match[0]),
  );

const hasRel = (attributes, token) =>
  typeof attributes.rel === 'string' && attributes.rel.toLowerCase().split(/\s+/).includes(token);

/**
 * Resolves an href to an absolute path under the build output, or null when it
 * is external or escapes the build output. A leading "/" is site-root relative.
 */
const resolveSitePath = (href) => {
  if (!isNonEmptyString(href)) return null;
  const withoutFragment = href.split('#')[0].split('?')[0];
  if (/^[a-z][a-z\d+.-]*:/i.test(withoutFragment) || withoutFragment.startsWith('//')) {
    return null;
  }
  let decoded = withoutFragment;
  try {
    decoded = decodeURIComponent(withoutFragment);
  } catch {
    // Keep the raw value; a malformed escape will simply fail to resolve.
  }
  const resolved = path.resolve(buildDir, decoded.replace(/^\/+/, ''));
  const relative = path.relative(buildDir, resolved);
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return resolved;
};

/** Records a failure unless href points at a real file under the build output. */
const checkLocalFile = (href, label) => {
  const file = resolveSitePath(href);
  if (!file) {
    fail(`${label} "${href}" does not resolve to a file under the build output`);
  } else if (!existsSync(file) || !statSync(file).isFile()) {
    fail(`${label} "${href}" points to a missing file (${relativeToBuild(file)})`);
  }
};

const indexPath = path.join(buildDir, 'index.html');
const indexHtml = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : null;
if (indexHtml === null) {
  fail(`index.html is missing in the build output (${buildDir}) - run "npx ng build" first`);
}

const links = indexHtml === null ? [] : findTags(indexHtml, 'link');
const metas = indexHtml === null ? [] : findTags(indexHtml, 'meta');

// --- index.html -> manifest -------------------------------------------------
let manifest = null;
if (indexHtml !== null) {
  const manifestLink = links.find((attributes) => hasRel(attributes, 'manifest'));
  if (!manifestLink || !isNonEmptyString(manifestLink.href)) {
    fail('index.html has no <link rel="manifest" href="...">');
  } else {
    const manifestPath = resolveSitePath(manifestLink.href);
    if (!manifestPath) {
      fail(
        `manifest link "${manifestLink.href}" does not resolve to a file under the build output`,
      );
    } else if (!existsSync(manifestPath) || !statSync(manifestPath).isFile()) {
      fail(
        `manifest link "${manifestLink.href}" points to a missing file (${relativeToBuild(manifestPath)})`,
      );
    } else {
      let parsed;
      try {
        parsed = JSON.parse(readFileSync(manifestPath, 'utf8'));
      } catch (error) {
        fail(`manifest ${relativeToBuild(manifestPath)} is not valid JSON: ${error.message}`);
      }
      if (parsed !== undefined) {
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          fail(`manifest ${relativeToBuild(manifestPath)} must be a JSON object`);
        } else {
          manifest = parsed;
        }
      }
    }
  }
}

// --- manifest content -------------------------------------------------------
if (manifest !== null) {
  if (!isNonEmptyString(manifest.name) && !isNonEmptyString(manifest.short_name)) {
    fail('manifest must have a non-empty "name" or "short_name"');
  }

  if (!isNonEmptyString(manifest.start_url)) {
    fail('manifest must have a non-empty "start_url"');
  }

  if (!REQUIRED_DISPLAY_MODES.includes(manifest.display)) {
    fail(
      `manifest "display" must be one of ${REQUIRED_DISPLAY_MODES.join(', ')} ` +
        `(got ${JSON.stringify(manifest.display)})`,
    );
  }

  if (
    manifest.prefer_related_applications !== undefined &&
    manifest.prefer_related_applications !== false
  ) {
    fail('manifest "prefer_related_applications" must be absent or false');
  }

  for (const key of ['background_color', 'theme_color']) {
    const value = manifest[key];
    if (!isNonEmptyString(value)) {
      fail(`manifest "${key}" is missing`);
    } else if (value.trim().toLowerCase() !== REQUIRED_THEME_COLOR) {
      fail(`manifest "${key}" must be "${REQUIRED_THEME_COLOR}" (got "${value}")`);
    }
  }

  const icons = manifest.icons;
  if (!Array.isArray(icons)) {
    fail('manifest "icons" must be an array');
  } else {
    if (icons.length === 0) fail('manifest "icons" must contain at least one icon');
    icons.forEach((icon, index) => {
      const label = `manifest icons[${index}]`;
      if (!icon || typeof icon !== 'object' || Array.isArray(icon)) {
        fail(`${label} must be an object`);
      } else if (!isNonEmptyString(icon.src)) {
        fail(`${label} has no "src"`);
      } else {
        checkLocalFile(icon.src, `${label}.src`);
      }
    });
    for (const size of REQUIRED_ICON_SIZES) {
      const found = icons.some(
        (icon) =>
          icon &&
          typeof icon === 'object' &&
          typeof icon.sizes === 'string' &&
          icon.sizes.split(/\s+/).includes(size) &&
          icon.type === 'image/png',
      );
      if (!found) fail(`manifest "icons" has no image/png icon with sizes "${size}"`);
    }
  }
}

// --- index.html apple touch icon and theme color ----------------------------
if (indexHtml !== null) {
  const appleTouchIcon = links.find((attributes) => hasRel(attributes, 'apple-touch-icon'));
  if (!appleTouchIcon || !isNonEmptyString(appleTouchIcon.href)) {
    fail('index.html has no <link rel="apple-touch-icon" href="...">');
  } else {
    checkLocalFile(appleTouchIcon.href, 'apple-touch-icon');
  }

  const themeColor = metas.find(
    (attributes) => (attributes.name || '').toLowerCase() === 'theme-color',
  );
  if (!themeColor) {
    fail('index.html has no <meta name="theme-color" content="...">');
  } else if (!isNonEmptyString(themeColor.content)) {
    fail('index.html <meta name="theme-color"> has an empty content');
  }
}

// --- result -----------------------------------------------------------------
if (failures.length > 0) {
  console.error(
    `manifest check failed (${failures.length} problem${failures.length === 1 ? '' : 's'}):`,
  );
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`manifest ok: ${manifest.icons.length} icons, display=${manifest.display}`);
}
