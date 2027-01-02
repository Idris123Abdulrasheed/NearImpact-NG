// Reads a CSV in the browser and shows every problem before anything is saved.
import { escapeHtml } from './ui/escape-html.js';
import { checkRow, parseCsv } from '../../lib/csv-rules.js';

export function initCsvImport(box, table, save, done) {
  box.innerHTML = `<p>Import ${table} from CSV. Everything arrives as pending.
    <a href="/templates/${table}.csv" download>Download the template</a></p><input type="file" accept=".csv"><div></div>`;
  const out = box.querySelector('div');
  box.querySelector('input').onchange = async (event) => {
    const rows = parseCsv(await event.target.files[0].text());
    const checked = rows.map((row, i) => ({ row, line: i + 2, errors: checkRow(table, row) }));
    const good = checked.filter((c) => !c.errors.length).slice(0, 200);
    out.innerHTML = `<p>${good.length} ready, ${rows.length - good.length} not imported.</p>
      <ul>${checked.filter((c) => c.errors.length).map((c) => `<li>Row ${c.line}: ${escapeHtml(c.errors.join('; '))}</li>`).join('')}</ul>
      <ol>${good.map((c) => `<li>${escapeHtml(c.row.title)}</li>`).join('')}</ol>
      ${good.length ? '<button type="button">Import as pending</button>' : ''}`;
    const button = out.querySelector('button');
    if (button) button.onclick = async () => {
      button.disabled = true;
      button.textContent = 'Importing…';
      try {
        const { added, problems } = await save(good.map((c) => c.row));
        done(`${added} imported. ${problems.join(' | ')}`);
      } catch (error) {
        button.disabled = false;
        button.textContent = error.message + ' (try again)';
      }
    };
  };
}
