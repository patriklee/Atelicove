import { useEffect, useState } from 'react';
import { dateKey } from './dashboardUtils';

const alertStorageScope = String(process.env.REACT_APP_USE_MOCK_API || '').toLowerCase() === 'true' ? 'mock' : 'live';

const recordKey = (alertID, record) => {
  if (alertID === 'overdue-deadlines') {
    return JSON.stringify([alertID, record.projectID, record.actionItemID, dateKey(record.dueDate)]);
  }
  return JSON.stringify([alertID, record.workOrderID ?? record.projectID]);
};

const readClearedRecords = storageKey => {
  try {
    const saved = storageKey ? JSON.parse(window.localStorage.getItem(storageKey)) : null;
    return new Set(Array.isArray(saved) ? saved.filter(key => typeof key === 'string') : []);
  } catch {
    return new Set();
  }
};

export default function useClearedAlerts(workerID) {
  const storageKey = workerID == null ? null : `atelicove.clearedAlertRecords.${alertStorageScope}.${workerID}`;
  const [stored, setStored] = useState(() => ({ storageKey, records: readClearedRecords(storageKey) }));

  useEffect(() => {
    setStored({ storageKey, records: readClearedRecords(storageKey) });
    if (!storageKey) return undefined;

    const sync = event => {
      if (event.key === storageKey || event.key === null) {
        setStored({ storageKey, records: readClearedRecords(storageKey) });
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [storageKey]);

  const getVisibleAlert = alert => {
    if (stored.storageKey !== storageKey || !stored.records.size) return alert;
    const records = alert.records.filter(record => !stored.records.has(recordKey(alert.id, record)));
    return { ...alert, records, count: records.length };
  };

  const clearRecord = (alertID, record) => {
    if (!storageKey) return false;
    try {
      const records = readClearedRecords(storageKey);
      records.add(recordKey(alertID, record));
      window.localStorage.setItem(storageKey, JSON.stringify([...records]));
      setStored({ storageKey, records });
      return true;
    } catch {
      return false;
    }
  };

  return { getVisibleAlert, clearRecord };
}
