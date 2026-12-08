import api from '@/common/js/api';
import { $ } from '@/common/js/dom';
import { copyModalText, showCopyFeedback } from './copyFeedback.js';

export function initTableDdlModal({ projectName, modelName, tableName }) {
  const modal = $('#tableDdlModal');
  const status = $('#tableDdlStatus');
  const statement = $('#tableDdlStatement');
  const copyButton = $('#copyTableDdl');
  let requestController;

  $('#tableDdlTitle').textContent = `DDL for ${tableName}`;

  modal.addEventListener('show.bs.modal', async () => {
    const controller = new AbortController();
    requestController = controller;
    copyButton.disabled = true;
    statement.hidden = true;
    statement.textContent = '';
    status.classList.remove('text-danger');
    status.textContent = 'Loading DDL…';

    try {
      const result = await api.post(
        '/sql-client/ddl',
        { project_name: projectName, model_name: modelName, object_name: tableName },
        { signal: controller.signal, silent: true }
      );
      if (controller.signal.aborted) return;

      const ddl = result?.ddl;
      if (typeof ddl !== 'string' || !ddl.trim()) {
        status.textContent = 'No DDL is available for this object.';
        return;
      }

      statement.textContent = ddl;
      statement.hidden = false;
      copyButton.disabled = false;
      status.textContent = '';
    } catch (error) {
      if (controller.signal.aborted) return;

      const detail = error.data?.detail;
      status.classList.add('text-danger');
      status.textContent =
        typeof detail === 'string' && detail ? detail : 'Could not load the DDL. Try again.';
    }
  });

  copyButton.addEventListener('click', async () => {
    const { signal } = requestController;
    status.textContent = '';
    status.classList.remove('text-danger');

    try {
      await copyModalText(statement.textContent, copyButton, 'DDL to copy');
      if (!signal.aborted) showCopyFeedback(copyButton);
    } catch {
      if (signal.aborted) return;

      status.classList.add('text-danger');
      status.textContent = 'Could not copy the DDL. Please select and copy it manually.';
    }
  });

  modal.addEventListener('hide.bs.modal', () => requestController?.abort());
  $('#showDdlBtn').disabled = false;
}
