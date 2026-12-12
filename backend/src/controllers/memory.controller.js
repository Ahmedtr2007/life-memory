import * as memoryService from '../services/memory.service.js';

export async function createMemory(req, res) {
  const memory = await memoryService.createMemory(req.user, req.body);
  res.status(201).json({ memory });
}

export async function listMemories(req, res) {
  const memories = await memoryService.listMemories(req.user);
  res.json({ memories });
}
