import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROLE_PERMISSIONS } from '../config/roles.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function createInitialData() {
  const now = new Date().toISOString();
  return {
    users: [
      { id: 'usr-1', name: 'Aarav Sharma', email: 'superadmin@greenloop.eco', phone: '+91-9876500001', role: 'super_admin', zone: 'All Zones', greenPoints: 4850, greenScore: 96, status: 'active', avatar: 'AS', createdAt: now },
      { id: 'usr-2', name: 'Priya Nair', email: 'municipality@greenloop.eco', phone: '+91-9876500002', role: 'municipality_admin', zone: 'Zone A - Central', greenPoints: 3200, greenScore: 91, status: 'active', avatar: 'PN', createdAt: now },
      { id: 'usr-3', name: 'Vikram Reddy', email: 'agency@greenloop.eco', phone: '+91-9876500003', role: 'collection_agency', zone: 'Zone B - North', greenPoints: 2640, greenScore: 88, status: 'active', avatar: 'VR', createdAt: now },
      { id: 'usr-4', name: 'Meera Kapoor', email: 'recycler@greenloop.eco', phone: '+91-9876500004', role: 'recycling_company', zone: 'Industrial Park', greenPoints: 3910, greenScore: 94, status: 'active', avatar: 'MK', createdAt: now },
      { id: 'usr-5', name: 'Raju Verma', email: 'worker@greenloop.eco', phone: '+91-9876500005', role: 'field_worker', zone: 'Zone A - Central', greenPoints: 1890, greenScore: 89, status: 'active', avatar: 'RV', createdAt: now },
      { id: 'usr-6', name: 'Ananya Rao', email: 'citizen@greenloop.eco', phone: '+91-9876500006', role: 'citizen', zone: 'Zone A - Central', greenPoints: 1420, greenScore: 86, status: 'active', avatar: 'AR', createdAt: now },
      { id: 'usr-7', name: 'EcoTech Towers', email: 'business@greenloop.eco', phone: '+91-9876500007', role: 'organization', zone: 'Zone C - Tech Corridor', greenPoints: 5120, greenScore: 92, status: 'active', avatar: 'ET', createdAt: now },
    ],
    otps: {},
    wasteRecords: [
      { id: 'wst-101', title: 'HDPE Plastic Packaging Batch', category: 'Plastic', weightKg: 245, source: 'EcoTech Towers', zone: 'Zone C - Tech Corridor', status: 'recycled', carbonSavedKg: 416.5, recordedBy: 'usr-7', createdAt: now },
      { id: 'wst-102', title: 'Residential Organic Compostable', category: 'Organic', weightKg: 580, source: 'Greenwood Apartments', zone: 'Zone A - Central', status: 'collected', carbonSavedKg: 319.0, recordedBy: 'usr-6', createdAt: now },
      { id: 'wst-103', title: 'Server Rack & Copper E-Waste', category: 'E-Waste', weightKg: 135, source: 'CyberHub Unit 4', zone: 'Zone C - Tech Corridor', status: 'processing', carbonSavedKg: 675.0, recordedBy: 'usr-4', createdAt: now },
      { id: 'wst-104', title: 'Corrugated Cardboard & Paper', category: 'Paper', weightKg: 410, source: 'City Mall Sector 12', zone: 'Zone B - North', status: 'recycled', carbonSavedKg: 492.0, recordedBy: 'usr-3', createdAt: now },
      { id: 'wst-105', title: 'Beverage Glass Bottles', category: 'Glass', weightKg: 190, source: 'Lakeview District', zone: 'Zone A - Central', status: 'pending', carbonSavedKg: 133.0, recordedBy: 'usr-6', createdAt: now },
    ],
    reports: [
      { id: 'rep-201', title: 'Overflowing public bin near Metro Gate 2', category: 'Plastic', severity: 'high', location: '17.4435, 78.3772', zone: 'Zone A - Central', estimatedKg: 95, status: 'dispatched', reportedBy: 'Ananya Rao', assignedWorker: 'Raju Verma', createdAt: now },
      { id: 'rep-202', title: 'Illegal construction & metal dumping', category: 'Metal', severity: 'critical', location: '17.4921, 78.3911', zone: 'Zone B - North', estimatedKg: 420, status: 'open', reportedBy: 'Priya Nair', assignedWorker: 'Unassigned', createdAt: now },
      { id: 'rep-203', title: 'E-waste pile behind market complex', category: 'E-Waste', severity: 'medium', location: '17.4280, 78.4125', zone: 'Zone C - Tech Corridor', estimatedKg: 65, status: 'resolved', reportedBy: 'EcoTech Towers', assignedWorker: 'Raju Verma', createdAt: now },
    ],
    collections: [
      { id: 'col-301', pickupCode: 'PK-901', address: 'EcoTech Towers, Phase 2', zone: 'Zone C - Tech Corridor', wasteType: 'E-Waste', scheduledDate: '2026-12-02', timeSlot: '09:00 - 11:00', vehicleId: 'EV-TRK-04', assignedWorker: 'Raju Verma', weightKg: 135, status: 'scheduled', createdAt: now },
      { id: 'col-302', pickupCode: 'PK-902', address: 'Greenwood Apartments Block B', zone: 'Zone A - Central', wasteType: 'Organic', scheduledDate: '2026-12-01', timeSlot: '07:00 - 09:00', vehicleId: 'EV-TRK-01', assignedWorker: 'Raju Verma', weightKg: 580, status: 'in_progress', createdAt: now },
      { id: 'col-303', pickupCode: 'PK-903', address: 'Sector 12 Market Hub', zone: 'Zone B - North', wasteType: 'Paper', scheduledDate: '2026-12-01', timeSlot: '14:00 - 16:00', vehicleId: 'EV-TRK-07', assignedWorker: 'Kiran Das', weightKg: 410, status: 'completed', createdAt: now },
    ],
    routes: [
      { id: 'rte-401', name: 'Central Morning Eco Loop', zone: 'Zone A - Central', driver: 'Raju Verma', vehicleId: 'EV-TRK-01', stops: ['Metro Gate 2', 'Greenwood Apts', 'Lakeview Park', 'Central MRF'], distanceKm: 18.4, estimatedMinutes: 52, fuelSavedLiters: 4.8, status: 'active', efficiencyScore: 94 },
      { id: 'rte-402', name: 'Tech Corridor E-Waste Express', zone: 'Zone C - Tech Corridor', driver: 'Suresh Babu', vehicleId: 'EV-TRK-04', stops: ['EcoTech Towers', 'CyberHub Unit 4', 'Solar Plant', 'E-Cycle Hub'], distanceKm: 24.1, estimatedMinutes: 64, fuelSavedLiters: 6.2, status: 'optimized', efficiencyScore: 97 },
      { id: 'rte-403', name: 'North Industrial Sweep', zone: 'Zone B - North', driver: 'Kiran Das', vehicleId: 'EV-TRK-07', stops: ['Sector 12 Hub', 'Warehouse Row', 'North Transfer Stn'], distanceKm: 15.8, estimatedMinutes: 45, fuelSavedLiters: 3.9, status: 'completed', efficiencyScore: 91 },
    ],
    recyclingBatches: [
      { id: 'rec-501', batchCode: 'RB-2026-01', material: 'HDPE Plastic', facility: 'GreenCycle MRF Plant 1', inputKg: 1200, recoveredKg: 1092, recoveryRate: 91, co2OffsetKg: 1856, status: 'completed', date: '2026-12-01' },
      { id: 'rec-502', batchCode: 'RB-2026-02', material: 'E-Waste & PCB', facility: 'Aura Metal Recovery', inputKg: 450, recoveredKg: 396, recoveryRate: 88, co2OffsetKg: 1980, status: 'processing', date: '2026-12-01' },
      { id: 'rec-503', batchCode: 'RB-2026-03', material: 'Organic Compost', facility: 'BioEarth Digester', inputKg: 2600, recoveredKg: 2340, recoveryRate: 90, co2OffsetKg: 1287, status: 'completed', date: '2026-11-30' },
    ],
    classifications: [
      { id: 'cls-601', itemName: 'Clear PET Water Bottle', detectedCategory: 'Plastic (PET-1)', confidence: 97.4, recyclable: true, recommendedBin: 'Blue Dry Recyclables', estimatedPoints: 25, co2SavedKg: 1.7, classifiedAt: now },
      { id: 'cls-602', itemName: 'Lithium-Ion Laptop Battery', detectedCategory: 'E-Waste / Hazardous', confidence: 95.8, recyclable: true, recommendedBin: 'Red E-Waste Dropoff', estimatedPoints: 80, co2SavedKg: 5.2, classifiedAt: now },
    ],
    bins: [
      { id: 'BIN-01', location: 'Central Metro Plaza', zone: 'Zone A - Central', wasteType: 'Plastic & Metal', fillLevel: 88, temperatureC: 29, batteryPct: 82, status: 'overflow_alert', lastPing: now },
      { id: 'BIN-02', location: 'EcoTech Campus Gate 1', zone: 'Zone C - Tech Corridor', wasteType: 'E-Waste', fillLevel: 42, temperatureC: 24, batteryPct: 95, status: 'healthy', lastPing: now },
      { id: 'BIN-03', location: 'Sector 12 Market', zone: 'Zone B - North', wasteType: 'Organic', fillLevel: 76, temperatureC: 31, batteryPct: 68, status: 'warning', lastPing: now },
      { id: 'BIN-04', location: 'Lakeview Promenade', zone: 'Zone A - Central', wasteType: 'Glass & Paper', fillLevel: 29, temperatureC: 25, batteryPct: 91, status: 'healthy', lastPing: now },
    ],
    pollutionReadings: [
      { id: 'pol-701', station: 'Central Plaza Sensor', zone: 'Zone A - Central', aqi: 62, pm25: 18.4, pm10: 34.2, waterPh: 7.2, waterTds: 210, dissolvedOxygen: 7.8, status: 'good', timestamp: now },
      { id: 'pol-702', station: 'North Industrial Ring', zone: 'Zone B - North', aqi: 138, pm25: 54.6, pm10: 96.1, waterPh: 6.4, waterTds: 485, dissolvedOxygen: 5.1, status: 'moderate_alert', timestamp: now },
      { id: 'pol-703', station: 'Tech Corridor Greenbelt', zone: 'Zone C - Tech Corridor', aqi: 44, pm25: 11.2, pm10: 21.8, waterPh: 7.4, waterTds: 165, dissolvedOxygen: 8.4, status: 'excellent', timestamp: now },
    ],
    carbonEntries: [
      { id: 'crb-801', entity: 'EcoTech Towers', month: 'Nov 2026', grossEmissionsKg: 4200, recyclingOffsetKg: 1950, evFleetOffsetKg: 640, netFootprintKg: 1610, status: 'on_track' },
      { id: 'crb-802', entity: 'City Municipality Fleet', month: 'Nov 2026', grossEmissionsKg: 8900, recyclingOffsetKg: 5120, evFleetOffsetKg: 1480, netFootprintKg: 2300, status: 'on_track' },
      { id: 'crb-803', entity: 'GreenCycle MRF Plant 1', month: 'Nov 2026', grossEmissionsKg: 3100, recyclingOffsetKg: 2840, evFleetOffsetKg: 320, netFootprintKg: -60, status: 'carbon_negative' },
    ],
    sustainabilityScores: [
      { id: 'sus-901', entity: 'EcoTech Towers', zone: 'Zone C - Tech Corridor', diversionRate: 89, energyEfficiency: 92, waterConservation: 88, compliance: 98, overallScore: 92, tier: 'Platinum Green' },
      { id: 'sus-902', entity: 'Zone A - Central Ward', zone: 'Zone A - Central', diversionRate: 84, energyEfficiency: 85, waterConservation: 82, compliance: 94, overallScore: 86, tier: 'Gold Eco' },
      { id: 'sus-903', entity: 'Zone B - North Ward', zone: 'Zone B - North', diversionRate: 68, energyEfficiency: 74, waterConservation: 70, compliance: 82, overallScore: 73, tier: 'Silver Improving' },
    ],
    rewardsCatalog: [
      { id: 'rwd-1', title: 'Metro Green Pass (₹250 Credit)', category: 'Transit', pointsCost: 500, stock: 45, redeemedCount: 18 },
      { id: 'rwd-2', title: 'Home Composting Starter Kit', category: 'Eco Gear', pointsCost: 850, stock: 22, redeemedCount: 12 },
      { id: 'rwd-3', title: 'Plant 5 Native Trees Certificate', category: 'Offset', pointsCost: 400, stock: 100, redeemedCount: 64 },
      { id: 'rwd-4', title: 'Solar Power Bank 10,000mAh', category: 'Hardware', pointsCost: 1400, stock: 10, redeemedCount: 5 },
    ],
    rewardTransactions: [
      { id: 'rtx-1', userId: 'usr-6', userName: 'Ananya Rao', action: 'earn', description: 'Classified & dropped 12kg PET plastic', points: 180, createdAt: now },
      { id: 'rtx-2', userId: 'usr-7', userName: 'EcoTech Towers', action: 'earn', description: 'Zero-landfill weekly milestone', points: 600, createdAt: now },
    ],
    marketplaceListings: [
      { id: 'mkt-1', material: 'Sorted HDPE Flakes (Grade A)', seller: 'GreenCycle MRF Plant 1', category: 'Plastic', quantityKg: 1500, pricePerKg: 42, location: 'Industrial Park', purityPct: 98, status: 'available' },
      { id: 'mkt-2', material: 'Baled Kraft Cardboard', seller: 'EcoTech Towers', category: 'Paper', quantityKg: 2200, pricePerKg: 18, location: 'Zone C - Tech Corridor', purityPct: 95, status: 'available' },
      { id: 'mkt-3', material: 'Recovered Copper & Aluminum', seller: 'Aura Metal Recovery', category: 'Metal', quantityKg: 480, pricePerKg: 310, location: 'Industrial Park', purityPct: 99, status: 'available' },
    ],
    organizations: [
      { id: 'org-1', name: 'EcoTech Towers Pvt Ltd', type: 'Business / Organization', zone: 'Zone C - Tech Corridor', licenseNo: 'GL-ORG-4412', monthlyQuotaKg: 5000, recycledKg: 4450, status: 'verified' },
      { id: 'org-2', name: 'GreenHaul Logistics', type: 'Waste Collection Agency', zone: 'Zone B - North', licenseNo: 'GL-COL-1190', monthlyQuotaKg: 25000, recycledKg: 21400, status: 'verified' },
      { id: 'org-3', name: 'GreenCycle MRF Plant 1', type: 'Recycling Company', zone: 'Industrial Park', licenseNo: 'GL-REC-8821', monthlyQuotaKg: 40000, recycledKg: 36800, status: 'verified' },
    ],
    workers: [
      { id: 'wrk-1', name: 'Raju Verma', zone: 'Zone A - Central', vehicleId: 'EV-TRK-01', shift: 'Morning (06:00 - 14:00)', assignedTasks: 4, completedToday: 3, status: 'on_duty', rating: 4.9 },
      { id: 'wrk-2', name: 'Kiran Das', zone: 'Zone B - North', vehicleId: 'EV-TRK-07', shift: 'Morning (06:00 - 14:00)', assignedTasks: 5, completedToday: 5, status: 'completed', rating: 4.8 },
      { id: 'wrk-3', name: 'Suresh Babu', zone: 'Zone C - Tech Corridor', vehicleId: 'EV-TRK-04', shift: 'Afternoon (12:00 - 20:00)', assignedTasks: 3, completedToday: 1, status: 'on_duty', rating: 4.7 },
    ],
    payments: [
      { id: 'pay-1', invoiceNo: 'INV-2026-881', party: 'EcoTech Towers', type: 'Collection Subscription', amountInr: 14500, method: 'UPI / Corporate', status: 'paid', date: '2026-12-01' },
      { id: 'pay-2', invoiceNo: 'INV-2026-882', party: 'GreenCycle MRF Plant 1', type: 'Marketplace Settlement', amountInr: 63000, method: 'NEFT', status: 'paid', date: '2026-11-30' },
      { id: 'pay-3', invoiceNo: 'INV-2026-883', party: 'Sector 12 Commercial Assoc', type: 'Bulk Pickup Fee', amountInr: 8200, method: 'Card', status: 'pending', date: '2026-12-01' },
    ],
    notifications: [
      { id: 'not-1', title: 'Bin Overflow Alert: BIN-01', message: 'Central Metro Plaza bin reached 88% capacity.', severity: 'warning', targetRole: 'all', read: false, createdAt: now },
      { id: 'not-2', title: 'North Industrial AQI Spike', message: 'PM2.5 reached 54.6 µg/m³ in Zone B - North.', severity: 'critical', targetRole: 'municipality_admin', read: false, createdAt: now },
      { id: 'not-3', title: 'Pickup PK-902 Dispatched', message: 'EV-TRK-01 assigned to Greenwood Apartments.', severity: 'info', targetRole: 'citizen', read: true, createdAt: now },
    ],
    complaints: [
      { id: 'cmp-1', ticketNo: 'TKT-501', subject: 'Missed organic pickup on 4th Cross', zone: 'Zone A - Central', priority: 'high', submittedBy: 'Ananya Rao', status: 'in_progress', resolutionNote: 'Reassigned to EV-TRK-01 afternoon sweep', createdAt: now },
      { id: 'cmp-2', ticketNo: 'TKT-502', subject: 'Strong odor near transfer station', zone: 'Zone B - North', priority: 'critical', submittedBy: 'Ward Resident Group', status: 'open', resolutionNote: 'Pending municipal inspection', createdAt: now },
    ],
    educationModules: [
      { id: 'edu-1', title: 'Plastic Resin Codes 1–7 Explained', category: 'Recycling', durationMin: 8, pointsReward: 50, completedBy: ['usr-6'], quizQuestion: 'Which resin code is standard clear water bottles?', options: ['PET (1)', 'PVC (3)', 'PS (6)'], correctIndex: 0 },
      { id: 'edu-2', title: 'Zero-Contamination Home Composting', category: 'Organic', durationMin: 10, pointsReward: 60, completedBy: [], quizQuestion: 'Which item should NOT go into a home aerobic compost bin?', options: ['Coffee grounds', 'Dry leaves', 'Engine oil'], correctIndex: 2 },
      { id: 'edu-3', title: 'Safe E-Waste & Battery Disposal', category: 'Hazardous', durationMin: 12, pointsReward: 80, completedBy: [], quizQuestion: 'Why must lithium batteries never enter regular compactor trucks?', options: ['Thermal runaway fire risk', 'Too lightweight', 'Dissolves in rain'], correctIndex: 0 },
    ],
    campaigns: [
      { id: 'cam-1', title: 'Lakeview Zero-Plastic Sunday Drive', zone: 'Zone A - Central', date: '2026-12-06', organizer: 'Municipality & Citizens', targetKg: 1200, participants: 84, rsvpedUsers: ['usr-6'], status: 'upcoming' },
      { id: 'cam-2', title: 'Tech Corridor E-Waste Collection Marathon', zone: 'Zone C - Tech Corridor', date: '2026-12-12', organizer: 'EcoTech Towers', targetKg: 2500, participants: 142, rsvpedUsers: ['usr-7'], status: 'upcoming' },
    ],
    platformConfig: {
      maintenanceMode: false,
      aiAutoDispatch: true,
      binAlertThresholdPct: 85,
      aqiAlertThreshold: 120,
      pointsPerKgRecycled: 15,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
    },
    auditLogs: [
      { id: 'aud-1', actor: 'Aarav Sharma (super_admin)', action: 'Updated binAlertThresholdPct to 85%', module: 'super-admin', timestamp: now },
      { id: 'aud-2', actor: 'Priya Nair (municipality_admin)', action: 'Dispatched report rep-201 to Raju Verma', module: 'reporting', timestamp: now },
    ],
  };
}

class Store {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        return { ...createInitialData(), ...parsed };
      }
    } catch {
      // Fallback to fresh seed data if file unreadable
    }
    return createInitialData();
  }

  save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch {
      // Continue operating in memory if disk write is unavailable
    }
  }

  addAudit(actor, action, module) {
    this.data.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actor,
      action,
      module,
      timestamp: new Date().toISOString(),
    });
    if (this.data.auditLogs.length > 200) this.data.auditLogs.length = 200;
    this.save();
  }
}

export const store = new Store();
