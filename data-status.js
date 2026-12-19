const feedTime = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  timeZone: 'UTC', timeZoneName: 'short'
});

function snapshotStatus(feed, hours) {
  if (!feed) return 'Unavailable';
  if (feed.sample) return 'Sample';
  const age = Date.now() - Date.parse(feed.time);
  return !Number.isFinite(age) || age > hours * 3_600_000 ? 'Delayed' : 'Live';
}

function snapshotTime(feed) {
  const time = Date.parse(feed?.time);
  return Number.isFinite(time) ? feedTime.format(time) : 'Time unavailable';
}
