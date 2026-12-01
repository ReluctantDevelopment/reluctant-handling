export type VectorValue = { x: number; y: number; z: number };
export type HandlingValues = Record<string, number | VectorValue>;

const fmt = (v: number): string => v.toFixed(4);

const FIELD_ORDER = [
  'fMass', 'fInitialDragCoeff', 'fDownforceModifier', 'fPercentSubmerged',
  'vecCentreOfMassOffset', 'vecInertiaMultiplier',
  'fDriveBiasFront', 'nInitialDriveGears', 'fInitialDriveForce', 'fDriveInertia',
  'fClutchChangeRateScaleUpShift', 'fClutchChangeRateScaleDownShift', 'fInitialDriveMaxFlatVel',
  'fBrakeForce', 'fBrakeBiasFront', 'fHandBrakeForce', 'fSteeringLock',
  'fTractionCurveMax', 'fTractionCurveMin', 'fTractionCurveLateral',
  'fTractionSpringDeltaMax', 'fLowSpeedTractionLossMult', 'fCamberStiffnesss',
  'fTractionBiasFront', 'fTractionLossMult',
  'fSuspensionForce', 'fSuspensionCompDamp', 'fSuspensionReboundDamp',
  'fSuspensionUpperLimit', 'fSuspensionLowerLimit', 'fSuspensionRaise', 'fSuspensionBiasFront',
  'fAntiRollBarForce', 'fAntiRollBarBiasFront', 'fRollCentreHeightFront', 'fRollCentreHeightRear',
  'fCollisionDamageMult', 'fWeaponDamageMult', 'fDeformationDamageMult', 'fEngineDamageMult',
  'fPetrolTankVolume', 'fPetrolConsumptionRate', 'fOilVolume',
  'fSeatOffsetDistX', 'fSeatOffsetDistY', 'fSeatOffsetDistZ',
  'nMonetaryValue',
];

// Runtime field name → handling.meta field name (only differs for a few car sub-handling fields)
interface SubFieldDef { meta: string; runtime: string }
const id = (f: string): SubFieldDef => ({ meta: f, runtime: f });

const CAR_SUB_FIELDS: SubFieldDef[] = [
  { meta: 'fBackEndPopUpCarImpulseMult',      runtime: 'fBackEndPopUpCarImpulseScale' },
  { meta: 'fBackEndPopUpBuildingImpulseMult', runtime: 'fBackEndPopUpBuildingImpulseScale' },
  id('fBackEndPopUpMaxDeltaSpeed'),
  id('fToeFront'), id('fToeRear'), id('fCamberFront'), id('fCamberRear'), id('fCastor'),
  id('fEngineResistance'), id('fMaxDriveBiasTransfer'), id('fJumpForceScale'),
  id('fIncreasedRearBrakesBiasMod'), id('fLowSpeedBumpSensitivity'),
];

const BIKE_SUB_FIELDS: SubFieldDef[] = [
  'fLeanFwdCOMMult', 'fLeanFwdForceMult', 'fLeanBakCOMMult', 'fLeanBakForceMult',
  'fMaxBankAngle', 'fFullAnimAngle', 'fDesLeanReturnFrac', 'fStickLeanMult',
  'fBrakingStabilityMult', 'fInAirSteerMult', 'fWheelieBalancePoint', 'fStoppieBalancePoint',
].map(id);

const PLANE_SUB_FIELDS: SubFieldDef[] = [
  'fThrust', 'fThrustFallOff', 'fThrustVectoring',
  'fYawMult', 'fYawStabilise', 'fSideSlipMult',
  'fRollMult', 'fRollStabilise', 'fPitchMult', 'fPitchStabilise',
  'fAttackLiftMult', 'fAttackDiveMult', 'fFormLiftMult',
  'fGearDownStartSpeed', 'fGearUpEndSpeed',
].map(id);

const HELI_SUB_FIELDS: SubFieldDef[] = [
  'fThrust', 'fThrustFallOff', 'fThrustVectoring',
  'fYawMult', 'fYawStabilise', 'fSideSlipMult',
  'fRollMult', 'fRollStabilise', 'fPitchMult', 'fPitchStabilise',
  'fAttackLiftMult', 'fAttackDiveMult', 'fFormLiftMult',
].map(id);

const BOAT_SUB_FIELDS: SubFieldDef[] = [
  'fThrust', 'fThrustFallOff', 'fDragCoeff', 'fRudder', 'fSinkMult', 'fAquaplaneForce',
].map(id);

interface SubHandlingConfig { className: string; fields: SubFieldDef[] }
const SUB_CONFIG: Record<string, SubHandlingConfig> = {
  car:   { className: 'CCarHandlingData',    fields: CAR_SUB_FIELDS },
  bike:  { className: 'CBikeHandlingData',   fields: BIKE_SUB_FIELDS },
  plane: { className: 'CFlyingHandlingData', fields: PLANE_SUB_FIELDS },
  heli:  { className: 'CFlyingHandlingData', fields: HELI_SUB_FIELDS },
  boat:  { className: 'CBoatHandlingData',   fields: BOAT_SUB_FIELDS },
};

export function generateHandlingXml(
  vehicleName: string,
  handling: HandlingValues,
  vehicleType = 'car',
  subHandling: Record<string, number> = {},
): string {
  const lines: string[] = [
    `<Item type="CHandlingData">`,
    `\t<handlingName>${vehicleName}</handlingName>`,
  ];

  for (const field of FIELD_ORDER) {
    const value = handling[field];
    if (typeof value === 'object') {
      const v = value as VectorValue;
      lines.push(`\t<${field} x="${fmt(v.x)}" y="${fmt(v.y)}" z="${fmt(v.z)}" />`);
    } else if (field.startsWith('n')) {
      const num = value !== undefined ? Math.round(value as number) : 0;
      lines.push(`\t<${field} value="${num}" />`);
    } else {
      const num = value !== undefined ? (value as number) : 0;
      lines.push(`\t<${field} value="${fmt(num)}" />`);
    }
  }

  lines.push(`\t<strModelFlags>0</strModelFlags>`);
  lines.push(`\t<strHandlingFlags>0</strHandlingFlags>`);
  lines.push(`\t<strDamageFlags>0</strDamageFlags>`);
  lines.push(`\t<AIHandling>AVERAGE</AIHandling>`);

  const subCfg = SUB_CONFIG[vehicleType];
  lines.push(`\t<SubHandlingData>`);
  if (subCfg) {
    lines.push(`\t\t<Item type="${subCfg.className}">`);
    for (const { meta, runtime } of subCfg.fields) {
      const val = subHandling[runtime] ?? 0;
      lines.push(`\t\t\t<${meta} value="${fmt(val)}" />`);
    }
    lines.push(`\t\t\t<strAdvancedFlags>0</strAdvancedFlags>`);
    lines.push(`\t\t</Item>`);
  }
  lines.push(`\t\t<Item type="NULL" />`);
  lines.push(`\t\t<Item type="NULL" />`);
  lines.push(`\t</SubHandlingData>`);

  lines.push(`</Item>`);
  return lines.join('\n');
}

// ── XML syntax highlighter ───────────────────────────────────────────────────

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function highlightXml(xml: string): string {
  return xml.split('\n').map(line => {
    const indent = /^(\t*)/.exec(line)![1];
    const t = line.slice(indent.length);

    // <Item type="...">
    const itemOpen = /^<Item type="([^"]+)">$/.exec(t);
    if (itemOpen) {
      return `${indent}<span class="xb">&lt;</span><span class="xt">Item</span> <span class="xa">type</span><span class="xb">=</span><span class="xv">"${esc(itemOpen[1])}"</span><span class="xb">&gt;</span>`;
    }

    // </Item>
    if (t === '</Item>') {
      return `${indent}<span class="xb">&lt;/</span><span class="xt">Item</span><span class="xb">&gt;</span>`;
    }

    // <Item type="NULL" />
    if (t === '<Item type="NULL" />') {
      return `${indent}<span class="xb">&lt;</span><span class="xt">Item</span> <span class="xa">type</span><span class="xb">=</span><span class="xv">"NULL"</span><span class="xb"> /&gt;</span>`;
    }

    // <SubHandlingData> / </SubHandlingData>
    if (t === '<SubHandlingData>') {
      return `${indent}<span class="xb">&lt;</span><span class="xt">SubHandlingData</span><span class="xb">&gt;</span>`;
    }
    if (t === '</SubHandlingData>') {
      return `${indent}<span class="xb">&lt;/</span><span class="xt">SubHandlingData</span><span class="xb">&gt;</span>`;
    }

    // <tag>content</tag>
    const textTag = /^<(\w+)>([^<]*)<\/\w+>$/.exec(t);
    if (textTag) {
      return `${indent}<span class="xb">&lt;</span><span class="xt">${esc(textTag[1])}</span><span class="xb">&gt;</span><span class="xc">${esc(textTag[2])}</span><span class="xb">&lt;/</span><span class="xt">${esc(textTag[1])}</span><span class="xb">&gt;</span>`;
    }

    // <tag value="..." />
    const valueTag = /^<(\w+) value="([^"]*)" \/>$/.exec(t);
    if (valueTag) {
      return `${indent}<span class="xb">&lt;</span><span class="xt">${esc(valueTag[1])}</span> <span class="xa">value</span><span class="xb">=</span><span class="xv">"${esc(valueTag[2])}"</span><span class="xb"> /&gt;</span>`;
    }

    // <tag x="..." y="..." z="..." />
    const vecTag = /^<(\w+) x="([^"]*)" y="([^"]*)" z="([^"]*)" \/>$/.exec(t);
    if (vecTag) {
      return `${indent}<span class="xb">&lt;</span><span class="xt">${esc(vecTag[1])}</span> <span class="xa">x</span><span class="xb">=</span><span class="xv">"${esc(vecTag[2])}"</span> <span class="xa">y</span><span class="xb">=</span><span class="xv">"${esc(vecTag[3])}"</span> <span class="xa">z</span><span class="xb">=</span><span class="xv">"${esc(vecTag[4])}"</span><span class="xb"> /&gt;</span>`;
    }

    return `${indent}<span class="xd">${esc(t)}</span>`;
  }).join('\n');
}

export function parseHandlingXml(xml: string): HandlingValues | null {
  const result: HandlingValues = {};
  for (const line of xml.split('\n')) {
    const trimmed = line.trim();

    // <field value="..." />
    const valueMatch = /^<(\w+)\s+value="([^"]+)"\s*\/?>$/.exec(trimmed);
    if (valueMatch) {
      const [, field, valueStr] = valueMatch;
      if (field === 'handlingName') continue;
      const value = field.startsWith('n') ? parseInt(valueStr, 10) : parseFloat(valueStr);
      if (isNaN(value)) return null;
      result[field] = value;
      continue;
    }

    // <field x="..." y="..." z="..." />
    const vecMatch = /^<(\w+)\s+x="([^"]+)"\s+y="([^"]+)"\s+z="([^"]+)"\s*\/?>$/.exec(trimmed);
    if (vecMatch) {
      const [, field, xs, ys, zs] = vecMatch;
      const x = parseFloat(xs), y = parseFloat(ys), z = parseFloat(zs);
      if (isNaN(x) || isNaN(y) || isNaN(z)) return null;
      result[field] = { x, y, z };
      continue;
    }
  }
  return Object.keys(result).length > 0 ? result : null;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.cssText = 'position:absolute;left:-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  }
}
