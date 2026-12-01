import { useEffect, useMemo, useRef, useState } from 'react';
import { Tooltip, Transition } from '@mantine/core';
import {
  IconX,
  IconDownload,
  IconRefresh,
  IconSearch,
  IconBolt,
  IconTrash,
  IconPencil,
  IconCheck,
  IconAdjustments,
  IconCode,
  IconBookmark,
  IconArrowBackUp,
  IconCopy,
} from '@tabler/icons-react';
import './App.css';
import { isEnvBrowser } from './utils/misc';
import { useNuiEvent } from './hooks/useNuiEvent';
import { fetchNui } from './utils/fetchNui';
import {
  copyToClipboard,
  generateHandlingXml,
  highlightXml,
  parseHandlingXml,
  type HandlingValues,
  type VectorValue,
} from './utils/exportHandling';
import { HANDLING_FIELDS, HANDLING_GROUPS, type HandlingField } from './data/handlingFields';
import {
  SUB_HANDLING_FIELDS,
  SUB_HANDLING_CLASS,
  SUB_GROUP_COLORS,
  type VehicleType,
} from './data/subHandlingFields';
import ParameterRow, { type ExpandedRow } from './components/ParameterRow';

const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  car:   'CAR',
  bike:  'BIKE',
  plane: 'PLANE',
  heli:  'HELI',
  boat:  'BOAT',
};

const MAIN_GROUP_COLORS: Record<string, string> = {
  Engine:     '#f59e0b',
  Drive:      '#3b82f6',
  Brakes:     '#ef4444',
  Traction:   '#10b981',
  Suspension: '#8b5cf6',
  Damage:     '#f97316',
  Misc:       '#94a3b8',
};

const DEBUG_HANDLING: HandlingValues = {
  fMass: 1700, fInitialDragCoeff: 0.27, fDownforceModifier: 0, fPercentSubmerged: 85,
  fDriveBiasFront: 0, nInitialDriveGears: 5, fInitialDriveForce: 0.27, fDriveInertia: 1,
  fClutchChangeRateScaleUpShift: 2.5, fClutchChangeRateScaleDownShift: 2.2,
  fInitialDriveMaxFlatVel: 100, fBrakeForce: 0.7, fBrakeBiasFront: 0.5, fHandBrakeForce: 0.8,
  fSteeringLock: 45, fTractionCurveMax: 2, fTractionCurveMin: 1.7, fTractionCurveLateral: 25,
  fTractionSpringDeltaMax: 0.2, fLowSpeedTractionLossMult: 1, fCamberStiffnesss: 0,
  fTractionBiasFront: 0.31, fTractionLossMult: 1, fSuspensionForce: 1.75,
  fSuspensionCompDamp: 0.9, fSuspensionReboundDamp: 0.4, fSuspensionUpperLimit: 0.11,
  fSuspensionLowerLimit: -0.14, fSuspensionRaise: 0, fSuspensionBiasFront: 0.43,
  fAntiRollBarForce: 0, fAntiRollBarBiasFront: 0.5, fRollCentreHeightFront: 0,
  fRollCentreHeightRear: 0, fCollisionDamageMult: 1, fWeaponDamageMult: 1,
  fDeformationDamageMult: 1, fEngineDamageMult: 1.5, fPetrolTankVolume: 65, fOilVolume: 3.5,
  vecCentreOfMassOffset: { x: 0, y: 0.1, z: -0.1 },
  vecInertiaMultiplier:  { x: 1, y: 1.2, z: 1.2 },
};

const DEBUG_SUB_HANDLING: Record<string, number> = {
  fToeFront: 0.0, fToeRear: 0.0, fCamberFront: -0.05, fCamberRear: -0.05,
  fCastor: 0.15, fEngineResistance: 0.08, fMaxDriveBiasTransfer: 0.7,
  fJumpForceScale: 1.0, fBackEndPopUpCarImpulseScale: 0.5,
  fBackEndPopUpBuildingImpulseScale: 0.5, fBackEndPopUpMaxDeltaSpeed: 2.0,
  fIncreasedRearBrakesBiasMod: 0.0, fLowSpeedBumpSensitivity: 0.3,
};

const TIP = { withArrow: true, openDelay: 250, position: 'bottom' as const, classNames: { tooltip: 'ui-tooltip' } };

const ALL_GROUPS = ['All', ...HANDLING_GROUPS] as const;
const PRESET_STORAGE_KEY = 'reluctant-handling:presets:v1';

type View = 'params' | 'code' | 'presets';
type ListItem =
  | { type: 'header'; group: string; color: string }
  | { type: 'row'; data: ExpandedRow; isSub: boolean };
type QuickSlot = 'Race Setup' | 'Daily Drive' | 'Track Day';

const QUICK_SAVE_SLOTS: QuickSlot[] = ['Race Setup', 'Daily Drive', 'Track Day'];
const QUICK_SLOT_STORAGE_PREFIX = 'reluctant-handling:quick-slot:v1:';

interface TuningPreset {
  id: string;
  name: string;
  vehicleName: string;
  vehicleType: VehicleType;
  createdAt: number;
  handling: HandlingValues;
  subHandling: Record<string, number>;
}

interface PresetPayload {
  name?: string;
  vehicleName?: string;
  vehicleType?: VehicleType;
  handling: HandlingValues;
  subHandling?: Record<string, number>;
}

const FIELD_META = new Map(HANDLING_FIELDS.map((f) => [f.field, f]));

const META_TO_RUNTIME: Record<string, string> = {
  fBackEndPopUpCarImpulseMult: 'fBackEndPopUpCarImpulseScale',
  fBackEndPopUpBuildingImpulseMult: 'fBackEndPopUpBuildingImpulseScale',
};

function isVectorValue(value: unknown): value is VectorValue {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.x === 'number' && typeof v.y === 'number' && typeof v.z === 'number';
}

function isVehicleType(value: unknown): value is VehicleType {
  return value === 'car' || value === 'bike' || value === 'plane' || value === 'heli' || value === 'boat';
}

function cloneHandling(source: HandlingValues): HandlingValues {
  const out: HandlingValues = {};
  for (const [field, value] of Object.entries(source)) {
    out[field] = isVectorValue(value) ? { x: value.x, y: value.y, z: value.z } : value;
  }
  return out;
}

function cloneSubHandling(source: Record<string, number>): Record<string, number> {
  return { ...source };
}

function clampForField(field: string, value: number): number {
  const meta = FIELD_META.get(field);
  if (!meta) return value;
  const clamped = Math.min(meta.max, Math.max(meta.min, value));
  return meta.type === 'int' ? Math.round(clamped) : clamped;
}

function parsePresetPayload(rawCode: string): PresetPayload {
  const binary = atob(rawCode.trim());
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json) as unknown;
  if (!parsed || typeof parsed !== 'object') throw new Error('Preset code is not valid JSON data.');

  const source = parsed as Record<string, unknown>;
  const handling = source.handling;
  if (!handling || typeof handling !== 'object') throw new Error('Preset code is missing handling values.');

  const normalizedHandling: HandlingValues = {};
  for (const [field, value] of Object.entries(handling as Record<string, unknown>)) {
    if (typeof value === 'number') {
      normalizedHandling[field] = clampForField(field, value);
    } else if (isVectorValue(value)) {
      const meta = FIELD_META.get(field);
      if (meta) {
        normalizedHandling[field] = {
          x: Math.min(meta.max, Math.max(meta.min, value.x)),
          y: Math.min(meta.max, Math.max(meta.min, value.y)),
          z: Math.min(meta.max, Math.max(meta.min, value.z)),
        };
      } else {
        normalizedHandling[field] = { x: value.x, y: value.y, z: value.z };
      }
    }
  }

  const subHandlingSource = source.subHandling;
  const normalizedSub: Record<string, number> = {};
  if (subHandlingSource && typeof subHandlingSource === 'object') {
    for (const [field, value] of Object.entries(subHandlingSource as Record<string, unknown>)) {
      if (typeof value === 'number') normalizedSub[field] = value;
    }
  }

  return {
    name: typeof source.name === 'string' ? source.name : undefined,
    vehicleName: typeof source.vehicleName === 'string' ? source.vehicleName : undefined,
    vehicleType: isVehicleType(source.vehicleType) ? source.vehicleType : undefined,
    handling: normalizedHandling,
    subHandling: normalizedSub,
  };
}

function makePresetCode(payload: PresetPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function expandFields(fields: HandlingField[]): ExpandedRow[] {
  return fields.flatMap((f): ExpandedRow[] => {
    if (f.type === 'vector') {
      return (['x', 'y', 'z'] as const).map((axis) => ({
        key: `${f.field}-${axis}`,
        field: f.field,
        label: `${f.label} ${axis.toUpperCase()}`,
        group: f.group, type: f.type, axis,
        min: f.min, max: f.max, step: f.step,
        description: f.description,
      }));
    }
    return [{
      key: f.field, field: f.field, label: f.label, group: f.group,
      type: f.type, axis: undefined,
      min: f.min, max: f.max, step: f.step, description: f.description,
    }];
  });
}

function getRowValue(row: ExpandedRow, handling: HandlingValues): number {
  const val = handling[row.field];
  if (row.axis && typeof val === 'object') return (val as VectorValue)[row.axis] ?? 0;
  return (val as number) ?? 0;
}

function isFieldModified(field: string, handling: HandlingValues, original: HandlingValues): boolean {
  const cur = handling[field];
  const orig = original[field];
  if (cur === undefined || orig === undefined) return false;
  if (typeof cur === 'object') {
    const c = cur as VectorValue, o = orig as VectorValue;
    return c.x !== o.x || c.y !== o.y || c.z !== o.z;
  }
  return cur !== orig;
}

function App() {
  const [visible, setVisible]                 = useState(isEnvBrowser());
  const [vehicleName, setVehicleName]         = useState(isEnvBrowser() ? 'POLICE' : '');
  const [vehicleType, setVehicleType]         = useState<VehicleType>('car');
  const [handling, setHandling]               = useState<HandlingValues>(isEnvBrowser() ? DEBUG_HANDLING : {});
  const [originalHandling, setOriginal]       = useState<HandlingValues>(isEnvBrowser() ? DEBUG_HANDLING : {});
  const [subHandling, setSubHandling]         = useState<Record<string, number>>(isEnvBrowser() ? DEBUG_SUB_HANDLING : {});
  const [originalSubHandling, setOriginalSub] = useState<Record<string, number>>(isEnvBrowser() ? DEBUG_SUB_HANDLING : {});
  const [search, setSearch]                   = useState('');
  const [activeGroup, setActiveGroup]         = useState<string>('All');

  const [copied, setCopied]                   = useState(false);
  const [view, setView]                       = useState<View>('params');
  const [upgradeState, setUpgradeState]       = useState<'idle' | 'done'>('idle');
  const [removeState, setRemoveState]         = useState<'idle' | 'done'>('idle');
  const [reloadState, setReloadState]         = useState<'idle' | 'done'>('idle');
  const [codeEditing, setCodeEditing]         = useState(false);
  const [editText, setEditText]               = useState('');
  const [codeError, setCodeError]             = useState<string | null>(null);
  const [presetName, setPresetName]           = useState('');
  const [presetCode, setPresetCode]           = useState('');
  const [status, setStatus]                   = useState<string | null>(null);
  const [presets, setPresets]                 = useState<TuningPreset[]>([]);
  const [slotInfo, setSlotInfo]               = useState<Partial<Record<QuickSlot, string>>>({});
  const [confirmDelete, setConfirmDelete]     = useState<string | null>(null);

  const statusTimer    = useRef<number>();
  const handlingRef    = useRef(handling);
  const subHandlingRef = useRef(subHandling);
  const vehicleTypeRef = useRef(vehicleType);

  useEffect(() => { handlingRef.current    = handling;    }, [handling]);
  useEffect(() => { subHandlingRef.current = subHandling; }, [subHandling]);
  useEffect(() => { vehicleTypeRef.current = vehicleType; }, [vehicleType]);

  const flash = (message: string) => {
    setStatus(message);
    window.clearTimeout(statusTimer.current);
    statusTimer.current = window.setTimeout(() => setStatus(null), 3500);
  };

  const readSlotInfo = () => {
    const info: Partial<Record<QuickSlot, string>> = {};
    for (const slot of QUICK_SAVE_SLOTS) {
      const code = window.localStorage.getItem(`${QUICK_SLOT_STORAGE_PREFIX}${slot}`);
      if (!code) continue;
      try {
        const payload = parsePresetPayload(code);
        info[slot] = `${payload.vehicleName ?? 'Unknown'} · ${VEHICLE_TYPE_LABELS[payload.vehicleType ?? 'car']}`;
      } catch {
        info[slot] = 'Unreadable';
      }
    }
    setSlotInfo(info);
  };

  useEffect(() => {
    readSlotInfo();
    const raw = window.localStorage.getItem(PRESET_STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) { flash('Saved presets were invalid and have been ignored.'); return; }
      const normalized: TuningPreset[] = parsed
        .filter((item) => item && typeof item === 'object')
        .map((item) => item as Partial<TuningPreset>)
        .filter((item) => !!item.id && !!item.name && !!item.handling)
        .map((item) => ({
          id: item.id as string,
          name: item.name as string,
          vehicleName: typeof item.vehicleName === 'string' ? item.vehicleName : 'UNKNOWN',
          vehicleType: isVehicleType(item.vehicleType) ? item.vehicleType : 'car',
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
          handling: cloneHandling(item.handling as HandlingValues),
          subHandling: cloneSubHandling((item.subHandling ?? {}) as Record<string, number>),
        }));
      setPresets(normalized);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown parse error';
      flash(`Failed to load presets: ${message}`);
    }
  }, []);

  const persistPresets = (next: TuningPreset[]) => {
    setPresets(next);
    window.localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(next));
  };

  // Applies a saved tune. Sub-handling only carries over between the same vehicle type.
  const loadTune = (nextHandling: HandlingValues, nextSub: Record<string, number>, type: VehicleType | undefined, name: string) => {
    const sameType = !type || type === vehicleTypeRef.current;
    applyState(nextHandling, sameType ? nextSub : subHandlingRef.current);
    setView('params');
    flash(sameType
      ? `Loaded "${name}".`
      : `Loaded "${name}" (main handling only, made for a ${VEHICLE_TYPE_LABELS[type].toLowerCase()}).`);
  };

  const saveQuickSlot = (slot: QuickSlot) => {
    const payload: PresetPayload = { name: slot, vehicleName: vehicleName || 'UNKNOWN', vehicleType, handling: cloneHandling(handlingRef.current), subHandling: cloneSubHandling(subHandlingRef.current) };
    window.localStorage.setItem(`${QUICK_SLOT_STORAGE_PREFIX}${slot}`, makePresetCode(payload));
    readSlotInfo();
    flash(`Saved to ${slot}.`);
  };

  const loadQuickSlot = (slot: QuickSlot) => {
    const code = window.localStorage.getItem(`${QUICK_SLOT_STORAGE_PREFIX}${slot}`);
    if (!code) { flash(`${slot} is empty.`); return; }
    try {
      const payload = parsePresetPayload(code);
      loadTune(payload.handling, payload.subHandling ?? {}, payload.vehicleType, slot);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown import error';
      flash(`Failed to load ${slot}: ${message}`);
    }
  };

  const applyDiffToVehicle = (nextHandling: HandlingValues, nextSub: Record<string, number>) => {
    const prevHandling = handlingRef.current;
    for (const [field, value] of Object.entries(nextHandling)) {
      const prevValue = prevHandling[field];
      if (isVectorValue(value)) {
        const prevVector = isVectorValue(prevValue) ? prevValue : null;
        if (prevVector && prevVector.x === value.x && prevVector.y === value.y && prevVector.z === value.z) continue;
        fetchNui('setHandlingVector', { field, ...value }, { data: 'ok' });
        continue;
      }
      if (typeof value !== 'number' || prevValue === value) continue;
      const meta = FIELD_META.get(field);
      if (meta?.type === 'int' || field.startsWith('n')) {
        fetchNui('setHandlingInt', { field, value: Math.round(value) }, { data: 'ok' });
      } else {
        fetchNui('setHandlingFloat', { field, value }, { data: 'ok' });
      }
    }
    const subClass = SUB_HANDLING_CLASS[vehicleTypeRef.current];
    const prevSub = subHandlingRef.current;
    const allSubFields = new Set([...Object.keys(prevSub), ...Object.keys(nextSub)]);
    for (const field of allSubFields) {
      const nextValue = nextSub[field];
      const prevValue = prevSub[field];
      if (nextValue === undefined || nextValue === prevValue) continue;
      fetchNui('setSubHandlingFloat', { field, className: subClass, value: nextValue }, { data: 'ok' });
    }
  };

  const applyState = (nextHandling: HandlingValues, nextSub: Record<string, number>) => {
    const h = cloneHandling(nextHandling);
    const s = cloneSubHandling(nextSub);
    applyDiffToVehicle(h, s);
    setHandling(h);
    setSubHandling(s);
  };

  useNuiEvent<{ vehicleName: string; vehicleType: VehicleType; handling: HandlingValues; subHandling: Record<string, number> }>('showEditor', (data) => {
    setVehicleName(data.vehicleName);
    setHandling(cloneHandling(data.handling));
    setOriginal(cloneHandling(data.handling));
    setVehicleType(data.vehicleType ?? 'car');
    setSubHandling(cloneSubHandling(data.subHandling ?? {}));
    setOriginalSub(cloneSubHandling(data.subHandling ?? {}));
    setSearch('');
    setActiveGroup('All');
    setView('params');
    setCodeEditing(false);
    setCodeError(null);
    setStatus(null);
    setConfirmDelete(null);
    setVisible(true);
  });

  const handleClose = () => { setVisible(false); fetchNui('closeEditor', {}, { data: 'ok' }); };

  const handleCloseRef = useRef(handleClose);
  handleCloseRef.current = handleClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !visible) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        target.blur();
        return;
      }
      handleCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible]);

  const handleChangeFloat = (field: string, value: number) => {
    const next = cloneHandling(handlingRef.current);
    next[field] = clampForField(field, value);
    applyState(next, subHandlingRef.current);
  };

  const handleChangeInt = (field: string, value: number) => {
    const next = cloneHandling(handlingRef.current);
    next[field] = clampForField(field, Math.round(value));
    applyState(next, subHandlingRef.current);
  };

  const handleChangeVector = (field: string, axis: 'x' | 'y' | 'z', value: number) => {
    const next = cloneHandling(handlingRef.current);
    const current = isVectorValue(next[field]) ? next[field] : { x: 0, y: 0, z: 0 };
    const meta = FIELD_META.get(field);
    const axisValue = meta ? Math.min(meta.max, Math.max(meta.min, value)) : value;
    next[field] = { ...current, [axis]: axisValue };
    applyState(next, subHandlingRef.current);
  };

  const handleRowChange = (row: ExpandedRow, value: number) => {
    if (row.axis)                handleChangeVector(row.field, row.axis, value);
    else if (row.type === 'int') handleChangeInt(row.field, value);
    else                         handleChangeFloat(row.field, value);
  };

  const handleRowReset = (row: ExpandedRow) => handleRowChange(row, getRowValue(row, originalHandling));

  const handleChangeSubFloat = (field: string, value: number) => {
    const nextSub = cloneSubHandling(subHandlingRef.current);
    nextSub[field] = value;
    applyState(handlingRef.current, nextSub);
  };

  const handleSubFieldReset = (field: string) => {
    const nextSub = cloneSubHandling(subHandlingRef.current);
    nextSub[field] = originalSubHandling[field] ?? 0;
    applyState(handlingRef.current, nextSub);
  };

  const handleReset = () => { setCodeEditing(false); setCodeError(null); applyState(originalHandling, originalSubHandling); };

  const handleMaxUpgrade = async () => {
    await fetchNui('maxUpgradeVehicle', {}, { data: 'ok' });
    setUpgradeState('done');
    setTimeout(() => setUpgradeState('idle'), 1500);
  };

  const handleRemoveMods = async () => {
    await fetchNui('removeVehicleMods', {}, { data: 'ok' });
    setRemoveState('done');
    setTimeout(() => setRemoveState('idle'), 1500);
  };

  const handleReload = async () => {
    await fetchNui('refreshEditor', {}, { data: 'ok' });
    setReloadState('done');
    setTimeout(() => setReloadState('idle'), 1500);
  };

  const handleExport = async () => {
    const xml = generateHandlingXml(vehicleName || 'UNKNOWN', handling, vehicleType, subHandling);
    if (await copyToClipboard(xml)) { setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };

  const handleEditCode = () => {
    setEditText(generateHandlingXml(vehicleName || 'UNKNOWN', handling, vehicleType, subHandling));
    setCodeError(null);
    setCodeEditing(true);
  };

  const handleApplyCode = () => {
    const parsed = parseHandlingXml(editText);
    if (!parsed) { setCodeError('Invalid XML — check your syntax and values.'); return; }
    const next = cloneHandling(handlingRef.current);
    const nextSub = cloneSubHandling(subHandlingRef.current);
    const subMeta = new Map(subFields.map((f) => [f.field, f]));
    for (const [rawField, value] of Object.entries(parsed)) {
      const field = META_TO_RUNTIME[rawField] ?? rawField;
      const meta = FIELD_META.get(field);
      if (meta) {
        next[field] = isVectorValue(value)
          ? { x: Math.min(meta.max, Math.max(meta.min, value.x)), y: Math.min(meta.max, Math.max(meta.min, value.y)), z: Math.min(meta.max, Math.max(meta.min, value.z)) }
          : clampForField(field, value);
        continue;
      }
      const sub = subMeta.get(field);
      if (sub && typeof value === 'number') nextSub[field] = Math.min(sub.max, Math.max(sub.min, value));
    }
    applyState(next, nextSub);
    setCodeEditing(false);
    setCodeError(null);
  };

  const handleSavePreset = () => {
    const name = presetName.trim() || `${vehicleName || 'Vehicle'} ${VEHICLE_TYPE_LABELS[vehicleType]}`;
    const preset: TuningPreset = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      name, vehicleName: vehicleName || 'UNKNOWN', vehicleType,
      createdAt: Date.now(),
      handling: cloneHandling(handlingRef.current),
      subHandling: cloneSubHandling(subHandlingRef.current),
    };
    persistPresets([preset, ...presets].slice(0, 120));
    setPresetName('');
    flash(`Saved "${name}".`);
  };

  const handleDeletePreset = (preset: TuningPreset) => {
    if (confirmDelete !== preset.id) { setConfirmDelete(preset.id); return; }
    setConfirmDelete(null);
    persistPresets(presets.filter((p) => p.id !== preset.id));
    flash(`Deleted "${preset.name}".`);
  };

  const handleLoadPreset = (preset: TuningPreset) => loadTune(preset.handling, preset.subHandling, preset.vehicleType, preset.name);

  const handleCopyCurrentPresetCode = async () => {
    const payload: PresetPayload = { name: presetName.trim() || `${vehicleName || 'Vehicle'} tune`, vehicleName: vehicleName || 'UNKNOWN', vehicleType, handling: cloneHandling(handlingRef.current), subHandling: cloneSubHandling(subHandlingRef.current) };
    if (await copyToClipboard(makePresetCode(payload))) flash('Tune code copied to clipboard.');
  };

  const handleCopyPresetCode = async (preset: TuningPreset) => {
    const payload: PresetPayload = { name: preset.name, vehicleName: preset.vehicleName, vehicleType: preset.vehicleType, handling: cloneHandling(preset.handling), subHandling: cloneSubHandling(preset.subHandling) };
    if (await copyToClipboard(makePresetCode(payload))) flash(`Copied the code for "${preset.name}".`);
  };

  const handleImportPresetCode = () => {
    if (!presetCode.trim()) { flash('Paste a tune code first.'); return; }
    try {
      const payload = parsePresetPayload(presetCode);
      const name = payload.name?.trim() || `Imported ${new Date().toLocaleTimeString()}`;
      const preset: TuningPreset = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        name, vehicleName: payload.vehicleName || vehicleName || 'UNKNOWN',
        vehicleType: payload.vehicleType ?? vehicleType, createdAt: Date.now(),
        handling: cloneHandling(payload.handling),
        subHandling: cloneSubHandling(payload.subHandling ?? {}),
      };
      persistPresets([preset, ...presets].slice(0, 120));
      setPresetCode('');
      loadTune(preset.handling, preset.subHandling, payload.vehicleType, preset.name);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown import error';
      flash(`Import failed: ${message}`);
    }
  };

  // ── Derived ────────────────────────────────────────────────────────────────
  const filteredFields = useMemo(() => HANDLING_FIELDS.filter((f) => {
    const matchesGroup = activeGroup === 'All' || f.group === activeGroup;
    const q = search.toLowerCase();
    return matchesGroup && (!q || f.label.toLowerCase().includes(q) || f.field.toLowerCase().includes(q));
  }), [activeGroup, search]);

  const expandedRows = useMemo(() => expandFields(filteredFields), [filteredFields]);

  const subFields = useMemo(() =>
    SUB_HANDLING_FIELDS.filter((f) => f.vehicleTypes.includes(vehicleType)),
  [vehicleType]);

  const listItems = useMemo((): ListItem[] => {
    const result: ListItem[] = [];

    if (search) {
      for (const row of expandedRows) result.push({ type: 'row', data: row, isSub: false });
      const q = search.toLowerCase();
      for (const f of subFields) {
        if (f.label.toLowerCase().includes(q) || f.field.toLowerCase().includes(q)) {
          result.push({ type: 'row', data: { key: f.field, field: f.field, label: f.label, group: f.group, type: f.type, axis: undefined, min: f.min, max: f.max, step: f.step, description: f.description }, isSub: true });
        }
      }
      return result;
    }

    if (activeGroup !== 'All') {
      for (const row of expandedRows) result.push({ type: 'row', data: row, isSub: false });
      return result;
    }

    let lastGroup = '';
    for (const row of expandedRows) {
      if (row.group !== lastGroup) {
        lastGroup = row.group;
        result.push({ type: 'header', group: row.group, color: MAIN_GROUP_COLORS[row.group] ?? '#60a5fa' });
      }
      result.push({ type: 'row', data: row, isSub: false });
    }

    if (subFields.length > 0) {
      let lastSubGroup = '';
      for (const f of subFields) {
        if (f.group !== lastSubGroup) {
          lastSubGroup = f.group;
          result.push({ type: 'header', group: f.group, color: SUB_GROUP_COLORS[f.group] ?? '#94a3b8' });
        }
        result.push({ type: 'row', data: { key: f.field, field: f.field, label: f.label, group: f.group, type: f.type, axis: undefined, min: f.min, max: f.max, step: f.step, description: f.description }, isSub: true });
      }
    }

    return result;
  }, [expandedRows, activeGroup, search, subFields]);

  const modifiedCount = useMemo(() =>
    HANDLING_FIELDS.filter((f) => isFieldModified(f.field, handling, originalHandling)).length,
  [handling, originalHandling]);

  const subModifiedCount = useMemo(() =>
    subFields.filter((f) => (subHandling[f.field] ?? 0) !== (originalSubHandling[f.field] ?? 0)).length,
  [subHandling, originalSubHandling, subFields]);

  const modifiedGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const f of HANDLING_FIELDS) {
      if (isFieldModified(f.field, handling, originalHandling)) groups.add(f.group);
    }
    return groups;
  }, [handling, originalHandling]);

  const rawXml        = useMemo(() => generateHandlingXml(vehicleName || 'UNKNOWN', handling, vehicleType, subHandling), [vehicleName, handling, vehicleType, subHandling]);
  const highlightedXml = useMemo(() => highlightXml(rawXml), [rawXml]);
  const visiblePresets = useMemo(() => presets.filter((p) => p.vehicleType === vehicleType), [presets, vehicleType]);

  const codeStatusText = codeEditing ? 'handling.meta · editing' : 'handling.meta · live preview';
  const codeHelpText   = codeEditing ? 'Edit the raw XML below, then apply or cancel changes.' : 'Preview the current tune as handling.meta XML.';

  const totalModified = modifiedCount + subModifiedCount;

  return (
    <div className={`app-container${codeEditing ? ' editing-mode' : ''}`}>

      <Transition transition="slide-down" mounted={visible} duration={300}>
        {(style) => (
          <div className="editor-layout" style={style}>
            <div className={`editor-panel${codeEditing ? ' editing-mode' : ''}`}>

              {/* Header */}
              <div className="editor-header">
                <div className="editor-title-group">
                  <div className="editor-title-block">
                    <span className="editor-title">Handling Editor</span>
                    {vehicleName ? (
                      <span className="editor-vehicle-name">
                        {vehicleName}
                        <span className="editor-vehicle-type">{VEHICLE_TYPE_LABELS[vehicleType]}</span>
                      </span>
                    ) : (
                      <span className="editor-vehicle-name editor-vehicle-name--empty">No vehicle</span>
                    )}
                  </div>
                </div>
                <div className="editor-actions">
                  <div className="editor-actions-group">
                    <Tooltip label={upgradeState === 'done' ? 'Upgraded' : 'Max performance upgrades'} {...TIP}>
                      <button
                        className={`editor-btn icon-btn upgrade-btn${upgradeState === 'done' ? ' done' : ''}`}
                        onClick={handleMaxUpgrade}
                        aria-label="Max performance upgrades"
                      >
                        {upgradeState === 'done' ? <IconCheck size={13} /> : <IconBolt size={13} />}
                      </button>
                    </Tooltip>
                    <Tooltip label={removeState === 'done' ? 'Mods removed' : 'Remove all mods'} {...TIP}>
                      <button
                        className={`editor-btn icon-btn remove-btn${removeState === 'done' ? ' done' : ''}`}
                        onClick={handleRemoveMods}
                        aria-label="Remove all mods"
                      >
                        {removeState === 'done' ? <IconCheck size={13} /> : <IconTrash size={13} />}
                      </button>
                    </Tooltip>
                    <Tooltip label={reloadState === 'done' ? 'Reloaded' : 'Reload values from vehicle'} {...TIP}>
                      <button
                        className={`editor-btn icon-btn reload-btn${reloadState === 'done' ? ' done' : ''}`}
                        onClick={handleReload}
                        aria-label="Reload values from vehicle"
                      >
                        {reloadState === 'done' ? <IconCheck size={13} /> : <IconRefresh size={13} />}
                      </button>
                    </Tooltip>
                  </div>
                  <div className="editor-actions-divider" />
                  <div className="editor-actions-group">
                    <Tooltip label="Copy handling.meta to clipboard" {...TIP}>
                      <button className={`editor-btn export-btn${copied ? ' copied' : ''}`} onClick={handleExport}>
                        {copied ? <IconCheck size={12} /> : <IconDownload size={12} />}
                        {copied ? 'Copied' : 'Export'}
                      </button>
                    </Tooltip>
                    <Tooltip label="Undo every change" {...TIP}>
                      <button className="editor-btn reset-btn" onClick={handleReset} disabled={totalModified === 0}>
                        <IconArrowBackUp size={12} />
                        Reset
                      </button>
                    </Tooltip>
                  </div>
                  <Tooltip label="Close (Esc)" {...TIP}>
                    <button className="editor-btn icon-btn close-btn" onClick={handleClose} aria-label="Close">
                      <IconX size={14} />
                    </button>
                  </Tooltip>
                </div>
              </div>

              {/* View tabs */}
              <div className="view-toggle">
                <button className={`view-btn${view === 'params' ? ' active' : ''}`} onClick={() => { setView('params'); setCodeEditing(false); setCodeError(null); }}>
                  <IconAdjustments size={13} />
                  <span>Parameters</span>
                </button>
                <button className={`view-btn${view === 'code' ? ' active' : ''}`} onClick={() => setView('code')}>
                  <IconCode size={13} />
                  <span>Code</span>
                </button>
                <button className={`view-btn${view === 'presets' ? ' active' : ''}`} onClick={() => setView('presets')}>
                  <IconBookmark size={13} />
                  <span>Presets</span>
                </button>
              </div>

              {/* Parameters view */}
              {view === 'params' && (
                <div className="editor-view-content">
                  <div className="editor-search">
                    <IconSearch size={13} className="search-icon" />
                    <input
                      className="editor-search-input"
                      type="text"
                      placeholder="Search parameters..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                      <button className="search-clear" onClick={() => setSearch('')}>
                        <IconX size={11} />
                      </button>
                    )}
                  </div>

                  <div className="group-tabs-scroll">
                    <div className="group-tabs">
                      {ALL_GROUPS.map((group) => (
                        <button
                          key={group}
                          className={`group-tab${activeGroup === group ? ' active' : ''}`}
                          onClick={() => setActiveGroup(group)}
                        >
                          {group}
                          {group !== 'All' && modifiedGroups.has(group) && (
                            <span className="tab-modified-dot" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="param-list">
                    {listItems.length === 0 ? (
                      <div className="param-empty">No parameters match</div>
                    ) : listItems.map((item, i) => {
                      if (item.type === 'header') {
                        return (
                          <div key={`h-${item.group}-${i}`} className="group-header-row">
                            <span className="group-header-dot" style={{ background: item.color }} />
                            <span className="group-header-label">{item.group}</span>
                          </div>
                        );
                      }
                      const row = item.data;
                      const { isSub } = item;
                      const modified = isSub
                        ? (subHandling[row.field] ?? 0) !== (originalSubHandling[row.field] ?? 0)
                        : isFieldModified(row.field, handling, originalHandling);
                      const originalValue = isSub
                        ? (originalSubHandling[row.field] ?? 0)
                        : getRowValue(row, originalHandling);
                      const groupColor = isSub
                        ? (SUB_GROUP_COLORS[row.group] ?? '#94a3b8')
                        : (MAIN_GROUP_COLORS[row.group] ?? '#60a5fa');
                      return (
                        <ParameterRow
                          key={row.key}
                          row={row}
                          value={isSub ? (subHandling[row.field] ?? 0) : getRowValue(row, handling)}
                          originalValue={originalValue}
                          onChange={(v) => isSub ? handleChangeSubFloat(row.field, v) : handleRowChange(row, v)}
                          onReset={modified ? () => (isSub ? handleSubFieldReset(row.field) : handleRowReset(row)) : undefined}
                          groupColor={groupColor}
                          modified={modified}
                          compareMode={true}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Presets view */}
              {view === 'presets' && (
                <div className="editor-view-content">
                  <div className="section-label">Quick slots</div>
                  <div className="quick-slot-grid">
                    {QUICK_SAVE_SLOTS.map((slot) => (
                      <div key={slot} className="quick-slot-row">
                        <div className="quick-slot-info">
                          <span className="quick-slot-name">{slot}</span>
                          <span className={`quick-slot-meta${slotInfo[slot] ? ' filled' : ''}`}>{slotInfo[slot] ?? 'Empty'}</span>
                        </div>
                        <div className="quick-slot-actions">
                          <button className="editor-btn" onClick={() => saveQuickSlot(slot)}>Save</button>
                          <button className="editor-btn" onClick={() => loadQuickSlot(slot)} disabled={!slotInfo[slot]}>Load</button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="section-label">Save or share</div>
                  <div className="preset-controls">
                    <div className="preset-inline">
                      <input
                        className="editor-search-input"
                        type="text"
                        placeholder={`${vehicleName || 'Vehicle'} tune`}
                        value={presetName}
                        maxLength={40}
                        onChange={(e) => setPresetName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleSavePreset(); }}
                      />
                      <button className="editor-btn apply-btn" onClick={handleSavePreset}>
                        <IconBookmark size={11} />
                        Save
                      </button>
                      <button className="editor-btn" onClick={handleCopyCurrentPresetCode}>
                        <IconCopy size={11} />
                        Copy code
                      </button>
                    </div>
                    <div className="preset-inline">
                      <input
                        className="editor-search-input"
                        type="text"
                        placeholder="Paste a tune code"
                        value={presetCode}
                        onChange={(e) => setPresetCode(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleImportPresetCode(); }}
                      />
                      <button className="editor-btn" onClick={handleImportPresetCode} disabled={!presetCode.trim()}>
                        <IconDownload size={11} />
                        Import
                      </button>
                    </div>
                  </div>

                  <div className="section-label">Saved for {VEHICLE_TYPE_LABELS[vehicleType].toLowerCase()}s</div>
                  <div className="param-list">
                    {visiblePresets.length === 0 ? (
                      <div className="param-empty">No saved tunes yet</div>
                    ) : visiblePresets.map((preset) => (
                      <div key={preset.id} className="preset-row">
                        <div className="preset-info">
                          <span className="preset-name">{preset.name}</span>
                          <span className="preset-meta">{preset.vehicleName} · {new Date(preset.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="preset-row-actions">
                          <button className="editor-btn" onClick={() => handleLoadPreset(preset)}>Load</button>
                          <button className="editor-btn" onClick={() => handleCopyPresetCode(preset)}>Code</button>
                          <button
                            className={`editor-btn close-btn${confirmDelete === preset.id ? ' confirm' : ' icon-btn'}`}
                            onClick={() => handleDeletePreset(preset)}
                            onMouseLeave={() => confirmDelete === preset.id && setConfirmDelete(null)}
                            aria-label="Delete preset"
                          >
                            {confirmDelete === preset.id ? 'Delete?' : <IconTrash size={11} />}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Code view */}
              {view === 'code' && (
                <div className="code-view">
                  <div className="code-view-head">
                    <div className="code-view-copy">
                      <div className="code-view-title">handling.meta</div>
                      <div className="code-view-subtitle">{codeHelpText}</div>
                    </div>
                    <div className="code-toolbar">
                      {codeEditing ? (
                        <>
                          <button className="editor-btn apply-btn" onClick={handleApplyCode}>
                            <IconCheck size={11} />
                            Apply
                          </button>
                          <button className="editor-btn cancel-edit-btn" onClick={() => { setCodeEditing(false); setCodeError(null); }}>
                            <IconX size={11} />
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button className="editor-btn edit-code-btn" onClick={handleEditCode}>
                          <IconPencil size={11} />
                          Edit
                        </button>
                      )}
                    </div>
                  </div>
                  {codeError && <div className="code-parse-error">{codeError}</div>}
                  <div className={`code-shell${codeEditing ? ' editing' : ''}`}>
                    {codeEditing ? (
                      <textarea
                        className="code-edit-textarea"
                        value={editText}
                        onChange={(e) => { setEditText(e.target.value); setCodeError(null); }}
                        spellCheck={false}
                        autoComplete="off"
                        autoCorrect="off"
                      />
                    ) : (
                      <pre
                        className="code-block"
                        dangerouslySetInnerHTML={{ __html: highlightedXml }}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Status bar */}
              <div className="editor-status">
                {view === 'params' && (
                  <span className="status-count">
                    {filteredFields.length} params{activeGroup === 'All' && subFields.length > 0 ? ` · ${subFields.length} sub` : ''}
                  </span>
                )}
                {view === 'code' && <span className="status-count">{codeStatusText}</span>}
                {view === 'presets' && (
                  <span className="status-count">{visiblePresets.length} saved {visiblePresets.length === 1 ? 'tune' : 'tunes'}</span>
                )}
                {status && <span className="status-message">{status}</span>}
                {!status && view === 'params' && totalModified > 0 && (
                  <span className="status-modified">{totalModified} modified</span>
                )}
              </div>

            </div>
          </div>
        )}
      </Transition>
    </div>
  );
}

export default App;
