import * as searchService from '../services/search.service.js';

export async function search(req, res) {
  const result = await searchService.searchMemories(req.user, res.locals.query);
  res.json(result);
}
