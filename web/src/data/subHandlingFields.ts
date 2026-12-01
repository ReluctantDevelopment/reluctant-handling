export type VehicleType = 'car' | 'bike' | 'plane' | 'heli' | 'boat';

export interface SubHandlingField {
  field: string;
  label: string;
  className: string;
  vehicleTypes: VehicleType[];
  group: string;
  type: 'float' | 'int';
  min: number;
  max: number;
  step: number;
  description: string;
}

export const SUB_HANDLING_CLASS: Record<VehicleType, string> = {
  car:   'CCarHandlingData',
  bike:  'CBikeHandlingData',
  plane: 'CFlyingHandlingData',
  heli:  'CFlyingHandlingData',
  boat:  'CBoatHandlingData',
};

export const SUB_GROUP_COLORS: Record<string, string> = {
  Alignment:  '#06b6d4',
  Drivetrain: '#3b82f6',
  Lean:       '#8b5cf6',
  Balance:    '#10b981',
  Thrust:     '#f59e0b',
  Control:    '#3b82f6',
  Lift:       '#10b981',
  Gear:       '#6b7280',
  Handling:   '#ef4444',
  Misc:       '#94a3b8',
};

export const SUB_HANDLING_FIELDS: SubHandlingField[] = [
  {
    field: 'fToeFront', label: 'Toe Front', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Alignment', type: 'float', min: -0.2, max: 0.2, step: 0.005,
    description: 'Toe angle of front wheels. Negative = toe-in (stability), positive = toe-out (turn-in).',
  },
  {
    field: 'fToeRear', label: 'Toe Rear', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Alignment', type: 'float', min: -0.2, max: 0.2, step: 0.005,
    description: 'Toe angle of rear wheels. Negative = toe-in (stability), positive = toe-out (agility).',
  },
  {
    field: 'fCamberFront', label: 'Camber Front', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Alignment', type: 'float', min: -0.2, max: 0.2, step: 0.005,
    description: 'Camber angle of front wheels. Negative values (tilted in at top) increase cornering grip.',
  },
  {
    field: 'fCamberRear', label: 'Camber Rear', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Alignment', type: 'float', min: -0.2, max: 0.2, step: 0.005,
    description: 'Camber angle of rear wheels. Negative values improve stability and rear grip.',
  },
  {
    field: 'fCastor', label: 'Caster', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Alignment', type: 'float', min: 0, max: 0.5, step: 0.01,
    description: 'Caster angle of the front steering axis. Higher values increase straight-line stability and steering feel.',
  },
  {
    field: 'fEngineResistance', label: 'Engine Resistance', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Drivetrain', type: 'float', min: 0, max: 1, step: 0.01,
    description: 'Engine braking magnitude. Higher values slow the car more aggressively when lifting off throttle.',
  },
  {
    field: 'fMaxDriveBiasTransfer', label: 'Max Drive Bias Transfer', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Drivetrain', type: 'float', min: 0, max: 1, step: 0.01,
    description: 'Maximum torque transfer in AWD systems. Higher values shift more torque to whichever axle has more grip.',
  },
  {
    field: 'fJumpForceScale', label: 'Jump Force Scale', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Misc', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Vertical impulse applied to the front of the vehicle when using hydraulics jump.',
  },
  {
    field: 'fBackEndPopUpCarImpulseScale', label: 'Rear Pop-Up Impulse', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Misc', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Rear-end kick impulse for hydraulic lowrider tricks.',
  },
  {
    field: 'fBackEndPopUpBuildingImpulseScale', label: 'Rear Pop-Up vs Building', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Misc', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Rear kick impulse scale when popping up near a wall or building.',
  },
  {
    field: 'fBackEndPopUpMaxDeltaSpeed', label: 'Rear Pop-Up Max Delta Speed', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Misc', type: 'float', min: 0, max: 10, step: 0.1,
    description: 'Maximum speed difference threshold for triggering the rear pop-up hydraulic effect.',
  },
  {
    field: 'fIncreasedRearBrakesBiasMod', label: 'Rear Brake Bias Modifier', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Misc', type: 'float', min: -1, max: 1, step: 0.01,
    description: 'Modifier to rear brake bias when the handbrake is applied. Positive shifts more force rearward.',
  },
  {
    field: 'fLowSpeedBumpSensitivity', label: 'Low Speed Bump Sensitivity', className: 'CCarHandlingData', vehicleTypes: ['car'],
    group: 'Misc', type: 'float', min: 0, max: 1, step: 0.01,
    description: 'Sensitivity to small surface bumps at low speeds. Higher values make the car react more to rough terrain.',
  },
  {
    field: 'fLeanFwdCOMMult', label: 'Lean Fwd CoM Mult', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Lean', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Centre-of-mass shift multiplier when leaning forward. Affects weight transfer under acceleration.',
  },
  {
    field: 'fLeanFwdForceMult', label: 'Lean Fwd Force', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Lean', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Rotational force applied when leaning forward on the bike.',
  },
  {
    field: 'fLeanBakCOMMult', label: 'Lean Back CoM Mult', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Lean', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Centre-of-mass shift multiplier when leaning backward. Affects wheelie tendency.',
  },
  {
    field: 'fLeanBakForceMult', label: 'Lean Back Force', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Lean', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Rotational force applied when leaning backward on the bike.',
  },
  {
    field: 'fMaxBankAngle', label: 'Max Bank Angle', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Lean', type: 'float', min: 0, max: 1.5, step: 0.01,
    description: 'Maximum lean/bank angle in radians. Higher values allow deeper cornering lean.',
  },
  {
    field: 'fFullAnimAngle', label: 'Full Anim Angle', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Lean', type: 'float', min: 0, max: 1.5, step: 0.01,
    description: 'Lean angle at which the full rider lean animation plays. Should be ≤ fMaxBankAngle.',
  },
  {
    field: 'fDesLeanReturnFrac', label: 'Lean Return Fraction', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Balance', type: 'float', min: 0, max: 1, step: 0.01,
    description: 'Fraction of desired lean angle to auto-return towards upright. Lower = slower self-righting.',
  },
  {
    field: 'fStickLeanMult', label: 'Stick Lean Mult', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Balance', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Multiplier for stick/input influence on bike lean. Higher = more responsive lean to player input.',
  },
  {
    field: 'fBrakingStabilityMult', label: 'Braking Stability', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Balance', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Stability multiplier while braking. Higher = harder to topple when stopping hard.',
  },
  {
    field: 'fInAirSteerMult', label: 'In-Air Steer Mult', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Balance', type: 'float', min: 0, max: 2, step: 0.05,
    description: 'Steering multiplier while airborne. Higher = more control for mid-air tricks and corrections.',
  },
  {
    field: 'fWheelieBalancePoint', label: 'Wheelie Balance Point', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Balance', type: 'float', min: 0, max: 1, step: 0.01,
    description: 'Balance point for wheelies. Lower = easier to maintain a wheelie without falling over.',
  },
  {
    field: 'fStoppieBalancePoint', label: 'Stoppie Balance Point', className: 'CBikeHandlingData', vehicleTypes: ['bike'],
    group: 'Balance', type: 'float', min: 0, max: 1, step: 0.01,
    description: 'Balance point for stoppies (front-wheel stands). Lower = easier to hold a stoppie.',
  },
  {
    field: 'fThrust', label: 'Thrust', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Thrust', type: 'float', min: 0, max: 1000, step: 5,
    description: 'Maximum engine thrust force. Higher values increase top speed and climb rate.',
  },
  {
    field: 'fThrustFallOff', label: 'Thrust Fall-Off', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Thrust', type: 'float', min: 0, max: 1000, step: 5,
    description: 'Speed at which thrust begins to fall off. Higher = engine stays more powerful at greater speeds.',
  },
  {
    field: 'fThrustVectoring', label: 'Thrust Vectoring', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Thrust', type: 'float', min: 0, max: 1, step: 0.01,
    description: 'Vectored thrust capability for VTOL. 1.0 = full thrust vectoring, enabling hovering.',
  },
  {
    field: 'fYawMult', label: 'Yaw Multiplier', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Control', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Yaw (left/right rotation) speed multiplier. Higher = faster yaw response.',
  },
  {
    field: 'fYawStabilise', label: 'Yaw Stabilise', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Control', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Auto-stabilization in yaw. Higher = aircraft resists unwanted yaw rotation.',
  },
  {
    field: 'fSideSlipMult', label: 'Side Slip Mult', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Control', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Side slip multiplier. Higher = more lateral drift during roll manoeuvres.',
  },
  {
    field: 'fRollMult', label: 'Roll Multiplier', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Control', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Roll speed multiplier. Higher = faster barrel rolls.',
  },
  {
    field: 'fRollStabilise', label: 'Roll Stabilise', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Control', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Auto-stabilization in roll. Higher = aircraft resists rolling and self-rights more aggressively.',
  },
  {
    field: 'fPitchMult', label: 'Pitch Multiplier', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Control', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Pitch speed multiplier. Higher = nose pitches up/down faster.',
  },
  {
    field: 'fPitchStabilise', label: 'Pitch Stabilise', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Control', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Auto-stabilization in pitch. Higher = aircraft resists pitching, feels more locked to horizontal.',
  },
  {
    field: 'fAttackLiftMult', label: 'Attack Lift Mult', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Lift', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Lift generated when flying at a positive attack angle (nose up). Higher = climbs faster.',
  },
  {
    field: 'fAttackDiveMult', label: 'Attack Dive Mult', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Lift', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Dive force multiplier when nose is pointed down. Higher = dives more aggressively.',
  },
  {
    field: 'fFormLiftMult', label: 'Formation Lift', className: 'CFlyingHandlingData', vehicleTypes: ['plane', 'heli'],
    group: 'Lift', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Lift bonus when flying in close formation with other aircraft.',
  },
  {
    field: 'fGearDownStartSpeed', label: 'Gear Down Speed', className: 'CFlyingHandlingData', vehicleTypes: ['plane'],
    group: 'Gear', type: 'float', min: 0, max: 200, step: 1,
    description: 'Speed (m/s) at which landing gear begins to deploy automatically.',
  },
  {
    field: 'fGearUpEndSpeed', label: 'Gear Up Speed', className: 'CFlyingHandlingData', vehicleTypes: ['plane'],
    group: 'Gear', type: 'float', min: 0, max: 200, step: 1,
    description: 'Speed (m/s) at which landing gear finishes retracting after takeoff.',
  },
  {
    field: 'fThrust', label: 'Thrust', className: 'CBoatHandlingData', vehicleTypes: ['boat'],
    group: 'Thrust', type: 'float', min: 0, max: 5000, step: 10,
    description: 'Engine thrust force. Higher values give more acceleration and top speed.',
  },
  {
    field: 'fThrustFallOff', label: 'Thrust Fall-Off', className: 'CBoatHandlingData', vehicleTypes: ['boat'],
    group: 'Thrust', type: 'float', min: 0, max: 5000, step: 10,
    description: 'Speed at which thrust starts to reduce. Higher = engine stays stronger at greater speeds.',
  },
  {
    field: 'fDragCoeff', label: 'Drag Coefficient', className: 'CBoatHandlingData', vehicleTypes: ['boat'],
    group: 'Handling', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Water drag coefficient. Higher = more resistance and lower top speed.',
  },
  {
    field: 'fRudder', label: 'Rudder Force', className: 'CBoatHandlingData', vehicleTypes: ['boat'],
    group: 'Handling', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Rudder force multiplier. Higher = sharper turning.',
  },
  {
    field: 'fSinkMult', label: 'Sink Multiplier', className: 'CBoatHandlingData', vehicleTypes: ['boat'],
    group: 'Handling', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Sinking rate multiplier when damaged. Higher = boat sinks faster when taking on water.',
  },
  {
    field: 'fAquaplaneForce', label: 'Aquaplane Force', className: 'CBoatHandlingData', vehicleTypes: ['boat'],
    group: 'Handling', type: 'float', min: 0, max: 5, step: 0.05,
    description: 'Force that lifts the bow at speed. Higher = hull rises more when moving fast (hydroplane effect).',
  },
];
