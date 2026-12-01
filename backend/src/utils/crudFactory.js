import { v4 as uuid } from 'uuid';
import { store } from '../data/store.js';

export function buildCrudHandlers({ collection, prefix, schema, updateSchema, moduleName, socketEvent }) {
  const getItems = () => store.data[collection];

  return {
    list: (req, res) => {
      const { search = '', status = '', zone = '', category = '' } = req.query;
      const q = String(search).trim().toLowerCase();
      const filtered = getItems().filter((item) => {
        if (status && String(item.status || '').toLowerCase() !== String(status).toLowerCase()) return false;
        if (zone && String(item.zone || '').toLowerCase() !== String(zone).toLowerCase()) return false;
        if (category && String(item.category || '').toLowerCase() !== String(category).toLowerCase()) return false;
        if (q) {
          return JSON.stringify(item).toLowerCase().includes(q);
        }
        return true;
      });
      res.json({ success: true, count: filtered.length, data: filtered });
    },

    getOne: (req, res) => {
      const found = getItems().find((i) => i.id === req.params.id);
      if (!found) return res.status(404).json({ success: false, error: 'Record not found' });
      return res.json({ success: true, data: found });
    },

    create: (req, res) => {
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          error: 'Parameter validation failed',
          details: parsed.error.flatten().fieldErrors,
        });
      }
      const record = {
        id: `${prefix}-${uuid().slice(0, 6)}`,
        ...parsed.data,
        createdAt: new Date().toISOString(),
      };
      getItems().unshift(record);
      store.addAudit(`${req.user.name} (${req.user.role})`, `Created ${record.id}`, moduleName);
      if (socketEvent && req.io) {
        req.io.emit(socketEvent, { action: 'created', data: record });
      }
      return res.status(201).json({ success: true, data: record });
    },

    update: (req, res) => {
      const idx = getItems().findIndex((i) => i.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'Record not found' });

      const activeSchema = updateSchema || schema.partial();
      const parsed = activeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          error: 'Parameter validation failed',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      getItems()[idx] = { ...getItems()[idx], ...parsed.data, updatedAt: new Date().toISOString() };
      store.addAudit(`${req.user.name} (${req.user.role})`, `Updated ${req.params.id}`, moduleName);
      if (socketEvent && req.io) {
        req.io.emit(socketEvent, { action: 'updated', data: getItems()[idx] });
      }
      return res.json({ success: true, data: getItems()[idx] });
    },

    remove: (req, res) => {
      const idx = getItems().findIndex((i) => i.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'Record not found' });
      const [removed] = getItems().splice(idx, 1);
      store.addAudit(`${req.user.name} (${req.user.role})`, `Deleted ${req.params.id}`, moduleName);
      if (socketEvent && req.io) {
        req.io.emit(socketEvent, { action: 'deleted', id: removed.id });
      }
      return res.json({ success: true, data: removed });
    },
  };
}
