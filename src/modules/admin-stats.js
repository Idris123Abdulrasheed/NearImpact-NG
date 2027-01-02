// The numbers and pie charts at the top of the dashboard.
export function renderStats(stats) {
  const cards = [
    ['Projects waiting', stats.projects.pending, 'projects'],
    ['Opportunities waiting', stats.opportunities.pending, 'opportunities'],
    ['Website submissions waiting', stats.projectSubs.pending + stats.oppSubs.pending, 'projectSubs'],
    ['Impactmakers waiting', stats.impactmakers.pending, 'impactmakers'],
    ['Published projects', stats.projects.approved, 'projects'],
    ['Published opportunities', stats.opportunities.approved, 'opportunities'],
    ['Activities', stats.activities, 'activity'],
    ['Impact hours', stats.hours, 'activity'],
    ['Subscribers', stats.subscribers, 'subscribers'],
  ];

  // A tilted pie drawn with CSS only. slices = [[name, value, colour], ...]
  const pie = (label, slices) => {
    const total = slices.reduce((sum, [, value]) => sum + value, 0);
    let end = 0;
    const stops = slices.map(([, value, colour]) => {
      const start = end;
      end += total ? (value / total) * 100 : 0;
      return `var(--${colour}) ${start}% ${end}%`;
    });
    const fill = total ? `conic-gradient(${stops.join(',')})` : 'var(--line)';
    const legend = slices
      .map(([name, value, colour]) => `<li><i style="background:var(--${colour})"></i>${name}<b>${value}</b></li>`).join('');
    return `<figure class="admin-pie"><figcaption>${label} (${total})</figcaption>
      <div class="admin-pie__disc" style="background:${fill}" aria-hidden="true"></div>
      <ul>${legend}</ul></figure>`;
  };
  const reviews = (h) => [['approved', h.approved, 'canopy'], ['pending', h.pending, 'sun'], ['rejected', h.rejected, 'clay']];
  document.getElementById('admin-stats').innerHTML =
    cards.map(([label, value, section]) =>
      `<button type="button" class="admin-page__stat" data-section="${section}"><span>${label}</span><strong>${Number(value)}</strong></button>`
    ).join('') +
    `<div class="admin-chart">${
      pie('Subscribers', [['this week', stats.thisWeek, 'indigo'], ['earlier', stats.subscribers - stats.thisWeek, 'sun']]) +
      pie('Projects', reviews(stats.projects)) +
      pie('Opportunities', reviews(stats.opportunities)) +
      pie('Impactmaker applications', reviews(stats.impactmakers))
    }</div>`;
}
