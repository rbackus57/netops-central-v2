const prisma = require('../prisma');

// ─── BILLING TIERS ────────────────────────────────────────────────

const listTiers = async (req, res) => {
  try {
    const tiers = await prisma.billingTier.findMany({
      orderBy: { sortOrder: 'asc' }
    });
    return res.json(tiers);
  } catch (err) {
    console.error('listTiers error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const createTier = async (req, res) => {
  const { name, minTenants, maxTenants, pricePerTenant, sortOrder } = req.body;
  if (!name || minTenants === undefined || pricePerTenant === undefined) {
    return res.status(400).json({ error: 'name, minTenants, and pricePerTenant are required' });
  }
  try {
    const tier = await prisma.billingTier.create({
      data: { name, minTenants, maxTenants, pricePerTenant, sortOrder: sortOrder || 0 }
    });
    return res.status(201).json(tier);
  } catch (err) {
    console.error('createTier error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const updateTier = async (req, res) => {
  const { name, minTenants, maxTenants, pricePerTenant, isActive, sortOrder } = req.body;
  try {
    const tier = await prisma.billingTier.update({
      where: { id: req.params.id },
      data: { name, minTenants, maxTenants, pricePerTenant, isActive, sortOrder }
    });
    return res.json(tier);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Tier not found' });
    console.error('updateTier error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteTier = async (req, res) => {
  try {
    await prisma.billingTier.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Tier not found' });
    console.error('deleteTier error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// ─── MSP BILLING PROFILE ──────────────────────────────────────────

const getBillingProfile = async (req, res) => {
  try {
    const profile = await prisma.mspBillingProfile.findUnique({
      where: { mspId: req.params.mspId },
      include: { subscription: true, msp: { select: { name: true } } }
    });
    return res.json(profile);
  } catch (err) {
    console.error('getBillingProfile error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const upsertBillingProfile = async (req, res) => {
  const { mspId } = req.params;
  const {
    billingContactName, billingContactEmail, billingAddress,
    billingCity, billingState, billingZip, billingCycle,
    paymentTerms, customPricePerTenant, platformFeeOverride,
    notes, qbCustomerId, taxable, taxRate,
    // subscription fields
    hasRMM, rmmMonthlyFee, rmmPerAgentFee,
    hasPSA, psaMonthlyFee, perConnectorFee, billableConnectors
  } = req.body;

  try {
    const profile = await prisma.mspBillingProfile.upsert({
      where: { mspId },
      update: {
        billingContactName, billingContactEmail, billingAddress,
        billingCity, billingState, billingZip, billingCycle,
        paymentTerms, customPricePerTenant, platformFeeOverride,
        notes, qbCustomerId,taxable, taxRate,
      },
      create: {
        mspId, billingContactName, billingContactEmail, billingAddress,
        billingCity, billingState, billingZip,
        billingCycle: billingCycle || 'MONTHLY',
        paymentTerms: paymentTerms || 'NET30',
        customPricePerTenant, platformFeeOverride, notes, qbCustomerId,
        taxable: taxable ?? false, taxRate,
	}
    });

    // Upsert subscription
    if (hasRMM !== undefined || hasPSA !== undefined) {
      await prisma.mspSubscription.upsert({
        where: { billingProfileId: profile.id },
        update: {
          hasRMM: hasRMM ?? false,
          rmmMonthlyFee: rmmMonthlyFee ?? 50.00,
          rmmPerAgentFee: rmmPerAgentFee ?? 2.00,
          hasPSA: hasPSA ?? false,
          psaMonthlyFee: psaMonthlyFee ?? 30.00,
          perConnectorFee: perConnectorFee ?? 10.00,
          billableConnectors: billableConnectors || [],
        },
        create: {
          mspId,
          billingProfileId: profile.id,
          hasRMM: hasRMM ?? false,
          rmmMonthlyFee: rmmMonthlyFee ?? 50.00,
          rmmPerAgentFee: rmmPerAgentFee ?? 2.00,
          hasPSA: hasPSA ?? false,
          psaMonthlyFee: psaMonthlyFee ?? 30.00,
          perConnectorFee: perConnectorFee ?? 10.00,
          billableConnectors: billableConnectors || [],
        }
      });
    }

    const updated = await prisma.mspBillingProfile.findUnique({
      where: { mspId },
      include: { subscription: true }
    });

    return res.json(updated);
  } catch (err) {
    console.error('upsertBillingProfile error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// ─── BILLING SNAPSHOTS ────────────────────────────────────────────

const generateSnapshot = async (req, res) => {
  const { mspId } = req.params;
  const snapshotMonth = req.body.month || new Date().toISOString().slice(0, 7);

  try {
    const [profile, tenants, agents, tiers] = await Promise.all([
      prisma.mspBillingProfile.findUnique({
        where: { mspId },
        include: { subscription: true, msp: { select: { name: true } } }
      }),
      prisma.tenant.findMany({ where: { mspId, isActive: true } }),
      prisma.agent.findMany({ where: { tenant: { mspId } } }),
      prisma.billingTier.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    ]);

    if (!profile) return res.status(404).json({ error: 'Billing profile not found' });

    const tenantCount = tenants.length;
    const agentCount = agents.length;

    // Determine tier
    let activeTier = tiers[tiers.length - 1];
    for (const tier of tiers) {
      if (tenantCount >= tier.minTenants && (tier.maxTenants === null || tenantCount <= tier.maxTenants)) {
        activeTier = tier;
        break;
      }
    }

    const pricePerTenant = profile.customPricePerTenant ?? activeTier.pricePerTenant;
    const platformFee = parseFloat(pricePerTenant) * tenantCount;

    const sub = profile.subscription;
    const rmmFee = sub?.hasRMM
      ? parseFloat(sub.rmmMonthlyFee) + (agentCount * parseFloat(sub.rmmPerAgentFee))
      : 0;
    const psaFee = sub?.hasPSA ? parseFloat(sub.psaMonthlyFee) : 0;
    const connectorFee = sub?.billableConnectors?.length
      ? sub.billableConnectors.length * parseFloat(sub.perConnectorFee)
      : 0;
 
    const subtotal = platformFee + rmmFee + psaFee + connectorFee;
    const taxRate = profile.taxable && profile.taxRate ? parseFloat(profile.taxRate) : 0;
    const taxAmount = subtotal * taxRate;
    const totalAmount = subtotal + taxAmount;

    const snapshot = await prisma.monthlyBillingSnapshot.upsert({
      where: {
        billingProfileId_snapshotMonth: {
          billingProfileId: profile.id,
          snapshotMonth,
        }
      },
      update: {
        tenantCount, agentCount,
        tierName: activeTier.name,
        pricePerTenant,
	platformFee, rmmFee, psaFee, connectorFee, subtotal, taxAmount, totalAmount,
      },
      create: {
        billingProfileId: profile.id,
        snapshotMonth, tenantCount, agentCount,
        tierName: activeTier.name,
        pricePerTenant,
        platformFee, rmmFee, psaFee, connectorFee, subtotal, taxAmount, totalAmount,
      }
    });

    return res.json({ snapshot, mspName: profile.msp.name });
  } catch (err) {
    console.error('generateSnapshot error:', err.message);
     console.error('generateSnapshot stack:', err.stack);	
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const listSnapshots = async (req, res) => {
  try {
    const snapshots = await prisma.monthlyBillingSnapshot.findMany({
      where: req.params.mspId ? { billingProfile: { mspId: req.params.mspId } } : {},
      include: { billingProfile: { include: { msp: { select: { name: true } } } } },
      orderBy: { snapshotMonth: 'desc' },
    });
    return res.json(snapshots);
  } catch (err) {
    console.error('listSnapshots error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const exportCSV = async (req, res) => {
  const { month } = req.query;
  try {
    const snapshots = await prisma.monthlyBillingSnapshot.findMany({
      where: month ? { snapshotMonth: month } : {},
      include: { billingProfile: { include: { msp: true, subscription: true } } },
      orderBy: { snapshotMonth: 'desc' },
    });

    const rows = [];
    rows.push(['Customer', 'Date', 'Service Item', 'Description', 'Qty', 'Rate', 'Amount'].join(','));

    for (const snap of snapshots) {
      const mspName = snap.billingProfile.msp.name;
      const date = `${snap.snapshotMonth}-01`;
      const sub = snap.billingProfile.subscription;

      // Platform fee
      if (parseFloat(snap.platformFee) > 0) {
        rows.push([
          `"${mspName}"`, date, 'Platform-Tenant',
          `"Tenants under management (${snap.tenantCount})"`,
          snap.tenantCount, snap.pricePerTenant, snap.platformFee
        ].join(','));
      }

      // RMM fee
      if (parseFloat(snap.rmmFee) > 0 && sub?.hasRMM) {
        rows.push([
          `"${mspName}"`, date, 'Addon-RMM',
          `"Hosted RMM base fee"`,
          1, sub.rmmMonthlyFee, sub.rmmMonthlyFee
        ].join(','));
        const agentFee = parseFloat(snap.rmmFee) - parseFloat(sub.rmmMonthlyFee);
        if (agentFee > 0) {
          rows.push([
            `"${mspName}"`, date, 'Addon-RMM-Agent',
            `"RMM per agent fee (${snap.agentCount} agents)"`,
            snap.agentCount, sub.rmmPerAgentFee, agentFee.toFixed(2)
          ].join(','));
        }
      }

      // PSA fee
      if (parseFloat(snap.psaFee) > 0) {
        rows.push([
          `"${mspName}"`, date, 'Addon-PSA',
          `"Hosted PSA fee"`,
          1, sub.psaMonthlyFee, snap.psaFee
        ].join(','));
      }

      // Connector fee
      if (parseFloat(snap.connectorFee) > 0) {
        rows.push([
          `"${mspName}"`, date, 'Addon-Connector',
          `"Managed connectors (${sub?.billableConnectors?.length || 0})"`,
          sub?.billableConnectors?.length || 0, sub?.perConnectorFee, snap.connectorFee
        ].join(','));
      }

      // Tax line
      if (parseFloat(snap.taxAmount) > 0) {
        rows.push([
          `"${mspName}"`, date, 'Sales-Tax',
          `"Sales tax (${(parseFloat(snap.billingProfile.taxRate) * 100).toFixed(2)}%)"`,
          1, snap.taxAmount, snap.taxAmount
        ].join(','));
      }

      // Mark as exported 
     await prisma.monthlyBillingSnapshot.update({
        where: { id: snap.id },
        data: { exportedAt: new Date() }
      });
    }

    const csv = rows.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="billing-${month || 'all'}.csv"`);
    return res.send(csv);
  } catch (err) {
    console.error('exportCSV error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  listTiers, createTier, updateTier, deleteTier,
  getBillingProfile, upsertBillingProfile,
  generateSnapshot, listSnapshots, exportCSV,
};
