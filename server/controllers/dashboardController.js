import { loadDashboardStats } from './scanController.js';
import { countAnalyses, listAnalyses } from '../services/thinkStore.js';

export async function getDashboardOverview(_req, res, next) {
  try {
    const [shieldStats, totalIdeas, recentAnalyses] = await Promise.all([
      loadDashboardStats(),
      countAnalyses(),
      listAnalyses(5)
    ]);
    res.json({
      think: {
        totalIdeas,
        recentAnalyses
      },
      shield: {
        ...shieldStats
      }
    });
  } catch (error) {
    next(error);
  }
}
