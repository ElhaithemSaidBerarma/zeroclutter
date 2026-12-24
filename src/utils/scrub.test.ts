import assert from 'node:assert/strict';
import { test } from 'node:test';

import { scrubEvent, scrubText } from './scrub';

test('paths, uris and file names are removed', () => {
  assert.equal(scrubText('open /storage/emulated/0/DCIM/Camera/IMG_1234.jpg failed'), 'open [path] failed');
  assert.equal(scrubText('uri content://media/external/images/media/42 gone'), 'uri [uri] gone');
  assert.equal(scrubText('file:///data/user/0/x/cache/a b.png'), '[uri] [file]');
  assert.equal(scrubText('Could not read "My Passport scan (2).pdf"'), 'Could not read "[file]"');
  assert.equal(scrubText('Holiday video.MP4 too big'), '[file] too big');
  assert.equal(scrubText('TypeError: undefined is not a function'), 'TypeError: undefined is not a function');
  assert.equal(scrubText('at app:///index.android.bundle:1:234'), 'at app:///index.android.bundle:1:234');
});

test('events lose identity fields and every string is scrubbed', () => {
  const event = {
    message: 'Delete failed for WhatsApp Image 2026-01-01.jpeg',
    user: { id: 'x' },
    server_name: 'phone',
    contexts: { device: { name: "Sara's phone", model: 'Pixel 8' } },
    breadcrumbs: [{ message: 'scan /sdcard/Download/cv.docx' }],
    exception: { values: [{ value: 'ENOENT /storage/emulated/0/a.apk' }] },
  };
  const out = scrubEvent(event);
  assert.equal(out.message, 'Delete [file]'); // names with spaces: up to 5 words go
  assert.equal(out.user, undefined);
  assert.equal(out.server_name, undefined);
  assert.deepEqual(out.contexts.device, { model: 'Pixel 8' });
  assert.equal(out.breadcrumbs[0].message, 'scan [path]');
  assert.equal(out.exception.values[0].value, 'ENOENT [path]');
  assert.equal(event.message.includes('WhatsApp'), true); // original untouched
});
