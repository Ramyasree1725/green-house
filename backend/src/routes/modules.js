import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuid } from 'uuid';
import { store } from '../data/store.js';
import { authenticate, requireModuleAccess } from '../middleware/auth.js';
import { buildCrudHandlers } from '../utils/crudFactory.js';
import { MODULES, ROLE_LABELS } from '../config/roles.js';

const router = Router();
const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

async function callAiService(endpoint, payload, fallbackFn) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${AI_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // AI microservice optional in local mode; fall back cleanly
  }
  return fallbackFn(payload);
}

// Helper for CRUD route mounting
function mountCrud(basePath, moduleId, config) {
  const h = buildCrudHandlers({ ...config, moduleName: moduleId });
  router.get(basePath, authenticate, requireModuleAccess(moduleId), h.list);
  router.get(`${basePath}/:id`, authenticate, requireModuleAccess(moduleId), h.getOne);
  router.post(basePath, authenticate, requireModuleAccess(moduleId), h.create);
  router.patch(`${basePath}/:id`, authenticate, requireModuleAccess(moduleId), h.update);
  router.delete(`${basePath}/:id`, authenticate, requireModuleAccess(moduleId), h.remove);
}

// 2. User Management
mountCrud('/users', 'users', {
  collection: 'users',
  prefix: 'usr',
  schema: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(6),
    role: z.enum(['super_admin', 'municipality_admin', 'collection_agency', 'recycling_company', 'field_worker', 'citizen', 'organization']),
    zone: z.string().min(2),
    status: z.enum(['active', 'suspended']).default('active'),
    greenPoints: z.coerce.number().min(0).default(100),
    greenScore: z.coerce.number().min(0).max(100).default(80),
  }),
});

// 3. Dashboard Overview
router.get('/dashboard', authenticate, requireModuleAccess('dashboard'), (req, res) => {
  const totalWasteKg = store.data.wasteRecords.reduce((s, w) => s + Number(w.weightKg || 0), 0);
  const recycledKg = store.data.wasteRecords
    .filter((w) => w.status === 'recycled')
    .reduce((s, w) => s + Number(w.weightKg || 0), 0);
  const totalCo2SavedKg = store.data.wasteRecords.reduce((s, w) => s + Number(w.carbonSavedKg || 0), 0);
  const activeBins = store.data.bins.length;
  const overflowBins = store.data.bins.filter((b) => b.fillLevel >= store.data.platformConfig.binAlertThresholdPct).length;
  const avgAqi = Math.round(
    store.data.pollutionReadings.reduce((s, r) => s + r.aqi, 0) / Math.max(1, store.data.pollutionReadings.length),
  );
  const openComplaints = store.data.complaints.filter((c) => c.status !== 'resolved').length;

  const categoryBreakdown = ['Plastic', 'Organic', 'E-Waste', 'Paper', 'Glass', 'Metal'].map((cat) => ({
    category: cat,
    weightKg: store.data.wasteRecords
      .filter((w) => w.category.toLowerCase() === cat.toLowerCase())
      .reduce((s, w) => s + Number(w.weightKg || 0), 0),
  }));

  res.json({
    success: true,
    data: {
      role: req.user.role,
      roleLabel: ROLE_LABELS[req.user.role],
      kpis: {
        totalWasteKg,
        recycledKg,
        diversionRatePct: totalWasteKg ? Math.round((recycledKg / totalWasteKg) * 100) : 0,
        totalCo2SavedKg: Number(totalCo2SavedKg.toFixed(1)),
        activeBins,
        overflowBins,
        avgAqi,
        openComplaints,
        greenPoints: req.user.greenPoints,
        greenScore: req.user.greenScore,
      },
      categoryBreakdown,
      recentNotifications: store.data.notifications.slice(0, 4),
      activeRoutes: store.data.routes,
    },
  });
});

// 4. Waste Management
mountCrud('/waste', 'waste', {
  collection: 'wasteRecords',
  prefix: 'wst',
  socketEvent: 'waste:updated',
  schema: z.object({
    title: z.string().min(2),
    category: z.enum(['Plastic', 'Organic', 'E-Waste', 'Paper', 'Glass', 'Metal']),
    weightKg: z.coerce.number().positive(),
    source: z.string().min(2),
    zone: z.string().min(2),
    status: z.enum(['pending', 'collected', 'processing', 'recycled']).default('pending'),
    carbonSavedKg: z.coerce.number().min(0).optional(),
  }),
});

// 5. Smart Waste Reporting
mountCrud('/reporting', 'reporting', {
  collection: 'reports',
  prefix: 'rep',
  socketEvent: 'report:updated',
  schema: z.object({
    title: z.string().min(3),
    category: z.string().min(2),
    severity: z.enum(['low', 'medium', 'high', 'critical']),
    location: z.string().min(3),
    zone: z.string().min(2),
    estimatedKg: z.coerce.number().positive(),
    status: z.enum(['open', 'dispatched', 'resolved']).default('open'),
    reportedBy: z.string().default('Citizen'),
    assignedWorker: z.string().default('Unassigned'),
  }),
});

// 6. Collection Management
mountCrud('/collections', 'collections', {
  collection: 'collections',
  prefix: 'col',
  socketEvent: 'collection:updated',
  schema: z.object({
    pickupCode: z.string().default(() => `PK-${Math.floor(100 + Math.random() * 900)}`),
    address: z.string().min(3),
    zone: z.string().min(2),
    wasteType: z.string().min(2),
    scheduledDate: z.string().min(4),
    timeSlot: z.string().min(3),
    vehicleId: z.string().default('EV-TRK-01'),
    assignedWorker: z.string().default('Raju Verma'),
    weightKg: z.coerce.number().positive(),
    status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']).default('scheduled'),
  }),
});

// 7. Route Management (+ AI optimization endpoint)
mountCrud('/routes', 'routes', {
  collection: 'routes',
  prefix: 'rte',
  socketEvent: 'route:updated',
  schema: z.object({
    name: z.string().min(2),
    zone: z.string().min(2),
    driver: z.string().min(2),
    vehicleId: z.string().min(2),
    stops: z.array(z.string()).min(1),
    distanceKm: z.coerce.number().positive(),
    estimatedMinutes: z.coerce.number().positive(),
    fuelSavedLiters: z.coerce.number().min(0).default(2.5),
    status: z.enum(['planned', 'active', 'optimized', 'completed']).default('planned'),
    efficiencyScore: z.coerce.number().min(0).max(100).default(90),
  }),
});

router.post('/routes/:id/optimize', authenticate, requireModuleAccess('routes'), async (req, res) => {
  const route = store.data.routes.find((r) => r.id === req.params.id);
  if (!route) return res.status(404).json({ success: false, error: 'Route not found' });

  const aiResult = await callAiService('/ai/optimize-route', { stops: route.stops, distanceKm: route.distanceKm }, (p) => ({
    optimizedStops: [...p.stops].reverse(),
    reducedDistanceKm: Number((p.distanceKm * 0.86).toFixed(1)),
    fuelSavedLiters: Number((route.fuelSavedLiters + 1.8).toFixed(1)),
    efficiencyScore: Math.min(99, route.efficiencyScore + 4),
    engine: 'local-heuristic',
  }));

  route.stops = aiResult.optimizedStops || route.stops;
  route.distanceKm = aiResult.reducedDistanceKm || route.distanceKm;
  route.fuelSavedLiters = aiResult.fuelSavedLiters || route.fuelSavedLiters;
  route.efficiencyScore = aiResult.efficiencyScore || route.efficiencyScore;
  route.status = 'optimized';
  store.addAudit(`${req.user.name} (${req.user.role})`, `Optimized route ${route.id}`, 'routes');
  return res.json({ success: true, data: route, meta: aiResult });
});

// 8. Recycling Management
mountCrud('/recycling', 'recycling', {
  collection: 'recyclingBatches',
  prefix: 'rec',
  schema: z.object({
    batchCode: z.string().default(() => `RB-${Math.floor(1000 + Math.random() * 9000)}`),
    material: z.string().min(2),
    facility: z.string().min(2),
    inputKg: z.coerce.number().positive(),
    recoveredKg: z.coerce.number().min(0),
    recoveryRate: z.coerce.number().min(0).max(100).optional(),
    co2OffsetKg: z.coerce.number().min(0).optional(),
    status: z.enum(['queued', 'processing', 'completed']).default('processing'),
    date: z.string().default(() => new Date().toISOString().slice(0, 10)),
  }),
});

// 9. Waste Classification (AI Classification)
router.get('/classification', authenticate, requireModuleAccess('classification'), (req, res) => {
  res.json({ success: true, count: store.data.classifications.length, data: store.data.classifications });
});

router.post('/classification/classify', authenticate, requireModuleAccess('classification'), async (req, res) => {
  const schema = z.object({
    itemName: z.string().min(2),
    description: z.string().optional().default(''),
    weightKg: z.coerce.number().positive().default(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Invalid classification input', details: parsed.error.flatten().fieldErrors });
  }

  const aiResult = await callAiService('/ai/classify-waste', parsed.data, ({ itemName, description, weightKg }) => {
    const text = `${itemName} ${description}`.toLowerCase();
    let detectedCategory = 'Mixed Recyclable';
    let recommendedBin = 'Blue Dry Recyclables';
    let co2Factor = 1.2;
    let pts = 20;
    if (/(plastic|pet|hdpe|bottle|wrapper|poly)/.test(text)) {
      detectedCategory = 'Plastic (PET / HDPE)';
      recommendedBin = 'Blue Plastic Bin';
      co2Factor = 1.7;
      pts = 25;
    } else if (/(battery|laptop|phone|pcb|wire|e-waste|electronic)/.test(text)) {
      detectedCategory = 'E-Waste / Hazardous';
      recommendedBin = 'Red E-Waste Dropoff';
      co2Factor = 5.0;
      pts = 80;
    } else if (/(food|peel|leaf|compost|organic|vegetable)/.test(text)) {
      detectedCategory = 'Organic Compostable';
      recommendedBin = 'Green Compost Bin';
      co2Factor = 0.55;
      pts = 15;
    } else if (/(paper|cardboard|box|newspaper)/.test(text)) {
      detectedCategory = 'Paper & Cardboard';
      recommendedBin = 'Blue Paper Bin';
      co2Factor = 1.2;
      pts = 20;
    } else if (/(glass|jar|wine)/.test(text)) {
      detectedCategory = 'Glass';
      recommendedBin = 'Yellow Glass Bin';
      co2Factor = 0.7;
      pts = 22;
    } else if (/(metal|aluminum|can|copper|steel)/.test(text)) {
      detectedCategory = 'Metal / Aluminum';
      recommendedBin = 'Grey Metal Bin';
      co2Factor = 3.1;
      pts = 45;
    }
    return {
      detectedCategory,
      confidence: 94.6,
      recyclable: true,
      recommendedBin,
      estimatedPoints: Math.round(pts * Math.max(1, weightKg)),
      co2SavedKg: Number((co2Factor * weightKg).toFixed(2)),
      engine: 'greenloop-nlp-classifier',
    };
  });

  const record = {
    id: `cls-${uuid().slice(0, 6)}`,
    itemName: parsed.data.itemName,
    ...aiResult,
    classifiedAt: new Date().toISOString(),
  };
  store.data.classifications.unshift(record);
  req.user.greenPoints += record.estimatedPoints || 20;
  store.addAudit(`${req.user.name} (${req.user.role})`, `AI classified "${record.itemName}" as ${record.detectedCategory}`, 'classification');
  return res.status(201).json({ success: true, data: record });
});

// 10. Bin Management (+ IoT telemetry ping)
mountCrud('/bins', 'bins', {
  collection: 'bins',
  prefix: 'BIN',
  socketEvent: 'bin:updated',
  schema: z.object({
    location: z.string().min(2),
    zone: z.string().min(2),
    wasteType: z.string().min(2),
    fillLevel: z.coerce.number().min(0).max(100),
    temperatureC: z.coerce.number().default(26),
    batteryPct: z.coerce.number().min(0).max(100).default(90),
    status: z.enum(['healthy', 'warning', 'overflow_alert', 'maintenance']).default('healthy'),
  }),
});

router.post('/bins/:id/telemetry', authenticate, requireModuleAccess('bins'), (req, res) => {
  const bin = store.data.bins.find((b) => b.id === req.params.id);
  if (!bin) return res.status(404).json({ success: false, error: 'Smart bin not found' });

  const parsed = z.object({
    fillLevel: z.coerce.number().min(0).max(100),
    temperatureC: z.coerce.number().optional(),
    batteryPct: z.coerce.number().min(0).max(100).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Invalid telemetry parameters' });
  }

  bin.fillLevel = parsed.data.fillLevel;
  if (parsed.data.temperatureC !== undefined) bin.temperatureC = parsed.data.temperatureC;
  if (parsed.data.batteryPct !== undefined) bin.batteryPct = parsed.data.batteryPct;
  bin.lastPing = new Date().toISOString();
  const threshold = store.data.platformConfig.binAlertThresholdPct;
  bin.status = bin.fillLevel >= threshold ? 'overflow_alert' : bin.fillLevel >= 70 ? 'warning' : 'healthy';

  if (bin.status === 'overflow_alert') {
    const alert = {
      id: `not-${uuid().slice(0, 6)}`,
      title: `Bin Overflow Alert: ${bin.id}`,
      message: `${bin.location} reached ${bin.fillLevel}% fill level.`,
      severity: 'warning',
      targetRole: 'all',
      read: false,
      createdAt: new Date().toISOString(),
    };
    store.data.notifications.unshift(alert);
    req.io?.emit('notification:new', alert);
  }
  req.io?.emit('bin:updated', { action: 'telemetry', data: bin });
  store.save();
  return res.json({ success: true, data: bin });
});

// 11. Pollution Monitoring
mountCrud('/pollution', 'pollution', {
  collection: 'pollutionReadings',
  prefix: 'pol',
  socketEvent: 'pollution:reading',
  schema: z.object({
    station: z.string().min(2),
    zone: z.string().min(2),
    aqi: z.coerce.number().min(0).max(500),
    pm25: z.coerce.number().min(0),
    pm10: z.coerce.number().min(0),
    waterPh: z.coerce.number().min(0).max(14),
    waterTds: z.coerce.number().min(0),
    dissolvedOxygen: z.coerce.number().min(0).default(7.5),
    status: z.enum(['excellent', 'good', 'moderate_alert', 'hazardous']).default('good'),
  }),
});

// 12. Carbon Tracking
mountCrud('/carbon', 'carbon', {
  collection: 'carbonEntries',
  prefix: 'crb',
  schema: z.object({
    entity: z.string().min(2),
    month: z.string().min(3),
    grossEmissionsKg: z.coerce.number().min(0),
    recyclingOffsetKg: z.coerce.number().min(0),
    evFleetOffsetKg: z.coerce.number().min(0).default(0),
    netFootprintKg: z.coerce.number().optional(),
    status: z.enum(['on_track', 'exceeded', 'carbon_negative']).default('on_track'),
  }),
});

// 13. Sustainability Score
mountCrud('/sustainability', 'sustainability', {
  collection: 'sustainabilityScores',
  prefix: 'sus',
  schema: z.object({
    entity: z.string().min(2),
    zone: z.string().min(2),
    diversionRate: z.coerce.number().min(0).max(100),
    energyEfficiency: z.coerce.number().min(0).max(100),
    waterConservation: z.coerce.number().min(0).max(100),
    compliance: z.coerce.number().min(0).max(100),
    overallScore: z.coerce.number().min(0).max(100).optional(),
    tier: z.string().default('Gold Eco'),
  }),
});

// 14. Rewards
router.get('/rewards', authenticate, requireModuleAccess('rewards'), (req, res) => {
  res.json({
    success: true,
    data: {
      userPoints: req.user.greenPoints,
      catalog: store.data.rewardsCatalog,
      transactions: store.data.rewardTransactions,
      leaderboard: [...store.data.users]
        .sort((a, b) => b.greenPoints - a.greenPoints)
        .map(({ id, name, role, greenPoints, greenScore }) => ({ id, name, role, greenPoints, greenScore })),
    },
  });
});

router.post('/rewards/redeem', authenticate, requireModuleAccess('rewards'), (req, res) => {
  const parsed = z.object({ rewardId: z.string().min(2) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'rewardId is required' });

  const item = store.data.rewardsCatalog.find((r) => r.id === parsed.data.rewardId);
  if (!item) return res.status(404).json({ success: false, error: 'Reward item not found' });
  if (item.stock <= 0) return res.status(400).json({ success: false, error: 'Reward out of stock' });
  if (req.user.greenPoints < item.pointsCost) {
    return res.status(400).json({ success: false, error: `Insufficient Green Points (need ${item.pointsCost})` });
  }

  req.user.greenPoints -= item.pointsCost;
  item.stock -= 1;
  item.redeemedCount += 1;
  const tx = {
    id: `rtx-${uuid().slice(0, 6)}`,
    userId: req.user.id,
    userName: req.user.name,
    action: 'redeem',
    description: `Redeemed ${item.title}`,
    points: -item.pointsCost,
    createdAt: new Date().toISOString(),
  };
  store.data.rewardTransactions.unshift(tx);
  store.addAudit(`${req.user.name} (${req.user.role})`, `Redeemed ${item.title}`, 'rewards');
  return res.json({ success: true, data: { remainingPoints: req.user.greenPoints, transaction: tx, item } });
});

// 15. Marketplace
mountCrud('/marketplace', 'marketplace', {
  collection: 'marketplaceListings',
  prefix: 'mkt',
  schema: z.object({
    material: z.string().min(2),
    seller: z.string().min(2),
    category: z.string().min(2),
    quantityKg: z.coerce.number().positive(),
    pricePerKg: z.coerce.number().positive(),
    location: z.string().min(2),
    purityPct: z.coerce.number().min(1).max(100).default(95),
    status: z.enum(['available', 'reserved', 'sold']).default('available'),
  }),
});

router.post('/marketplace/:id/order', authenticate, requireModuleAccess('marketplace'), (req, res) => {
  const listing = store.data.marketplaceListings.find((m) => m.id === req.params.id);
  if (!listing) return res.status(404).json({ success: false, error: 'Listing not found' });

  const parsed = z.object({
    quantityKg: z.coerce.number().positive(),
    paymentMethod: z.string().default('UPI / Corporate'),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'Valid quantityKg required' });
  if (parsed.data.quantityKg > listing.quantityKg) {
    return res.status(400).json({ success: false, error: `Only ${listing.quantityKg} kg available` });
  }

  listing.quantityKg -= parsed.data.quantityKg;
  if (listing.quantityKg === 0) listing.status = 'sold';

  const totalAmount = Math.round(parsed.data.quantityKg * listing.pricePerKg);
  const payment = {
    id: `pay-${uuid().slice(0, 6)}`,
    invoiceNo: `INV-2026-${Math.floor(100 + Math.random() * 900)}`,
    party: req.user.name,
    type: `Marketplace: ${listing.material} (${parsed.data.quantityKg} kg)`,
    amountInr: totalAmount,
    method: parsed.data.paymentMethod,
    status: 'paid',
    date: new Date().toISOString().slice(0, 10),
  };
  store.data.payments.unshift(payment);
  store.addAudit(`${req.user.name} (${req.user.role})`, `Ordered ${parsed.data.quantityKg}kg of ${listing.material}`, 'marketplace');
  return res.json({ success: true, data: { listing, payment } });
});

// 16. Organization Management
mountCrud('/organizations', 'organizations', {
  collection: 'organizations',
  prefix: 'org',
  schema: z.object({
    name: z.string().min(2),
    type: z.string().min(2),
    zone: z.string().min(2),
    licenseNo: z.string().min(3),
    monthlyQuotaKg: z.coerce.number().positive(),
    recycledKg: z.coerce.number().min(0).default(0),
    status: z.enum(['verified', 'pending', 'suspended']).default('verified'),
  }),
});

// 17. Worker Management
mountCrud('/workers', 'workers', {
  collection: 'workers',
  prefix: 'wrk',
  schema: z.object({
    name: z.string().min(2),
    zone: z.string().min(2),
    vehicleId: z.string().min(2),
    shift: z.string().min(3),
    assignedTasks: z.coerce.number().min(0).default(0),
    completedToday: z.coerce.number().min(0).default(0),
    status: z.enum(['on_duty', 'break', 'completed', 'off_duty']).default('on_duty'),
    rating: z.coerce.number().min(1).max(5).default(4.8),
  }),
});

// 18. Payment Management
mountCrud('/payments', 'payments', {
  collection: 'payments',
  prefix: 'pay',
  schema: z.object({
    invoiceNo: z.string().default(() => `INV-2026-${Math.floor(100 + Math.random() * 900)}`),
    party: z.string().min(2),
    type: z.string().min(2),
    amountInr: z.coerce.number().positive(),
    method: z.string().min(2),
    status: z.enum(['pending', 'paid', 'refunded']).default('paid'),
    date: z.string().default(() => new Date().toISOString().slice(0, 10)),
  }),
});

// 19. Notifications
router.get('/notifications', authenticate, requireModuleAccess('notifications'), (req, res) => {
  res.json({ success: true, data: store.data.notifications });
});

router.patch('/notifications/:id/read', authenticate, requireModuleAccess('notifications'), (req, res) => {
  const item = store.data.notifications.find((n) => n.id === req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'Notification not found' });
  item.read = true;
  store.save();
  return res.json({ success: true, data: item });
});

// 20. Analytics
router.get('/analytics', authenticate, requireModuleAccess('analytics'), (req, res) => {
  const { zone = 'all' } = req.query;
  const waste = zone === 'all'
    ? store.data.wasteRecords
    : store.data.wasteRecords.filter((w) => w.zone.toLowerCase() === String(zone).toLowerCase());

  const totalKg = waste.reduce((s, w) => s + Number(w.weightKg || 0), 0);
  const recycledKg = waste.filter((w) => w.status === 'recycled').reduce((s, w) => s + Number(w.weightKg || 0), 0);
  const totalRevenueInr = store.data.payments.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.amountInr || 0), 0);

  res.json({
    success: true,
    data: {
      zone,
      summary: {
        totalWasteKg: totalKg,
        recycledKg,
        recoveryRatePct: totalKg ? Math.round((recycledKg / totalKg) * 100) : 0,
        totalRevenueInr,
        activeWorkers: store.data.workers.filter((w) => w.status === 'on_duty').length,
      },
      monthlySeries: [
        { month: 'Jul', collectedKg: 3400, recycledKg: 2680, co2SavedKg: 4120 },
        { month: 'Aug', collectedKg: 3920, recycledKg: 3180, co2SavedKg: 4890 },
        { month: 'Sep', collectedKg: 4150, recycledKg: 3490, co2SavedKg: 5340 },
        { month: 'Oct', collectedKg: 4680, recycledKg: 4010, co2SavedKg: 6150 },
        { month: 'Nov', collectedKg: 5120, recycledKg: 4480, co2SavedKg: 6910 },
        { month: 'Dec', collectedKg: totalKg + 3800, recycledKg: recycledKg + 3200, co2SavedKg: 7420 },
      ],
    },
  });
});

// 21. AI Assistant
router.post('/ai-assistant/chat', authenticate, requireModuleAccess('ai-assistant'), async (req, res) => {
  const parsed = z.object({
    message: z.string().min(1),
    contextZone: z.string().optional().default('All Zones'),
  }).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Message parameter is required' });
  }

  const reply = await callAiService('/ai/chat', {
    message: parsed.data.message,
    zone: parsed.data.contextZone,
    metrics: {
      overflowBins: store.data.bins.filter((b) => b.fillLevel >= 85).map((b) => b.id),
      avgAqi: Math.round(store.data.pollutionReadings.reduce((s, r) => s + r.aqi, 0) / store.data.pollutionReadings.length),
      openReports: store.data.reports.filter((r) => r.status !== 'resolved').length,
    },
  }, ({ message, metrics }) => {
    const m = message.toLowerCase();
    let answer = `GreenLoop AI Advisor: We currently track ${store.data.wasteRecords.length} waste batches, ${metrics.openReports} active reports, and average city AQI of ${metrics.avgAqi}.`;
    if (m.includes('bin') || m.includes('overflow')) {
      answer = `Smart Bin Status: Bins currently above alert threshold: ${metrics.overflowBins.join(', ') || 'None'}. Recommend dispatching EV-TRK-01 immediately.`;
    } else if (m.includes('aqi') || m.includes('pollution') || m.includes('air')) {
      answer = `Pollution Insight: Average AQI is ${metrics.avgAqi}. Zone B - North is showing elevated PM2.5 (54.6 µg/m³); advise industrial exhaust audit and dust suppression.`;
    } else if (m.includes('plastic') || m.includes('recycle')) {
      answer = 'Recycling Tip: Rinse PET-1 and HDPE-2 plastics before drop-off. You earn 15–25 Green Points per kg and save ~1.7 kg CO2e per kg recycled.';
    } else if (m.includes('route') || m.includes('pickup')) {
      answer = 'Route Optimization: Tech Corridor E-Waste Express currently leads with 97% efficiency and 6.2L fuel saved.';
    }
    return { reply: answer, engine: 'greenloop-eco-assistant', timestamp: new Date().toISOString() };
  });

  return res.json({ success: true, data: reply });
});

// 22. Complaint Management
mountCrud('/complaints', 'complaints', {
  collection: 'complaints',
  prefix: 'cmp',
  socketEvent: 'complaint:updated',
  schema: z.object({
    ticketNo: z.string().default(() => `TKT-${Math.floor(500 + Math.random() * 499)}`),
    subject: z.string().min(3),
    zone: z.string().min(2),
    priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
    submittedBy: z.string().default('Citizen'),
    status: z.enum(['open', 'in_progress', 'resolved']).default('open'),
    resolutionNote: z.string().default('Queued for review'),
  }),
});

// 23. Education Center
router.get('/education', authenticate, requireModuleAccess('education'), (req, res) => {
  res.json({ success: true, data: store.data.educationModules });
});

router.post('/education/:id/complete', authenticate, requireModuleAccess('education'), (req, res) => {
  const mod = store.data.educationModules.find((e) => e.id === req.params.id);
  if (!mod) return res.status(404).json({ success: false, error: 'Education module not found' });

  const parsed = z.object({ selectedIndex: z.coerce.number().int().min(0) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'selectedIndex parameter required' });

  const isCorrect = parsed.data.selectedIndex === mod.correctIndex;
  if (!isCorrect) {
    return res.json({ success: true, data: { passed: false, message: 'Try again! Review the module concept.' } });
  }
  let awarded = 0;
  if (!mod.completedBy.includes(req.user.id)) {
    mod.completedBy.push(req.user.id);
    req.user.greenPoints += mod.pointsReward;
    awarded = mod.pointsReward;
    store.data.rewardTransactions.unshift({
      id: `rtx-${uuid().slice(0, 6)}`,
      userId: req.user.id,
      userName: req.user.name,
      action: 'earn',
      description: `Completed quiz: ${mod.title}`,
      points: awarded,
      createdAt: new Date().toISOString(),
    });
    store.save();
  }
  return res.json({ success: true, data: { passed: true, pointsAwarded: awarded, totalPoints: req.user.greenPoints } });
});

// 24. Community
mountCrud('/community', 'community', {
  collection: 'campaigns',
  prefix: 'cam',
  schema: z.object({
    title: z.string().min(3),
    zone: z.string().min(2),
    date: z.string().min(4),
    organizer: z.string().min(2),
    targetKg: z.coerce.number().positive(),
    participants: z.coerce.number().min(0).default(1),
    status: z.enum(['upcoming', 'active', 'completed']).default('upcoming'),
  }),
});

router.post('/community/:id/rsvp', authenticate, requireModuleAccess('community'), (req, res) => {
  const campaign = store.data.campaigns.find((c) => c.id === req.params.id);
  if (!campaign) return res.status(404).json({ success: false, error: 'Campaign not found' });
  if (!campaign.rsvpedUsers) campaign.rsvpedUsers = [];

  const already = campaign.rsvpedUsers.includes(req.user.id);
  if (!already) {
    campaign.rsvpedUsers.push(req.user.id);
    campaign.participants += 1;
    req.user.greenPoints += 30;
    store.addAudit(`${req.user.name} (${req.user.role})`, `Joined campaign ${campaign.title}`, 'community');
  }
  return res.json({ success: true, data: { campaign, joined: true, greenPoints: req.user.greenPoints } });
});

// 25. Super Admin Panel
router.get('/super-admin', authenticate, requireModuleAccess('super-admin'), (req, res) => {
  res.json({
    success: true,
    data: {
      config: store.data.platformConfig,
      modules: MODULES,
      roleLabels: ROLE_LABELS,
      auditLogs: store.data.auditLogs.slice(0, 40),
      systemHealth: {
        apiStatus: 'healthy',
        socketClients: req.io?.engine?.clientsCount || 0,
        storageMode: 'JSON + In-Memory Store',
        uptimeSeconds: Math.round(process.uptime()),
      },
    },
  });
});

router.patch('/super-admin/config', authenticate, requireModuleAccess('super-admin'), (req, res) => {
  const parsed = z.object({
    maintenanceMode: z.boolean().optional(),
    aiAutoDispatch: z.boolean().optional(),
    binAlertThresholdPct: z.coerce.number().min(50).max(99).optional(),
    aqiAlertThreshold: z.coerce.number().min(50).max(400).optional(),
    pointsPerKgRecycled: z.coerce.number().min(1).max(100).optional(),
    rolePermissions: z.record(z.array(z.string())).optional(),
  }).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Invalid config parameters' });
  }
  store.data.platformConfig = { ...store.data.platformConfig, ...parsed.data };
  store.addAudit(`${req.user.name} (${req.user.role})`, 'Updated Super Admin platform configuration', 'super-admin');
  return res.json({ success: true, data: store.data.platformConfig });
});

export default router;
