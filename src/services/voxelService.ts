export interface Voxel {
  x: number;
  y: number;
  z: number;
  color: string;
}

/**
 * Procedural 3D Voxel Generator with case-insensitive keyword matching for kid prompts.
 */
export const generateVoxelsFromPrompt = async (prompt: string): Promise<Voxel[]> => {
  await new Promise((resolve) => setTimeout(resolve, 450));

  const lower = (prompt || '').toLowerCase();
  const voxels: Voxel[] = [];

  const accentColor = lower.includes('lava') || lower.includes('fire') || lower.includes('red')
    ? '#ef4444'
    : lower.includes('ice') || lower.includes('snow') || lower.includes('blue')
      ? '#38bdf8'
      : lower.includes('gold') || lower.includes('desert') || lower.includes('sand')
        ? '#f59e0b'
        : lower.includes('purple') || lower.includes('magic')
          ? '#8b5cf6'
          : '#22c55e';

  const wallColor = lower.includes('ice') ? '#bae6fd' : lower.includes('lava') ? '#7f1d1d' : '#64748b';
  const topColor = lower.includes('ice') ? '#e0f2fe' : lower.includes('lava') ? '#ef4444' : '#475569';

  if (lower.includes('castle') || lower.includes('fort') || lower.includes('tower')) {
    for (let x = -4; x <= 4; x++) {
      for (let z = -4; z <= 4; z++) {
        voxels.push({ x, y: 0, z, color: '#94a3b8' });
        if (Math.abs(x) === 4 || Math.abs(z) === 4) {
          for (let y = 1; y < 4; y++) voxels.push({ x, y, z, color: wallColor });
          if (x % 2 === 0 && z % 2 === 0) voxels.push({ x, y: 4, z, color: topColor });
        }
      }
    }
  } else if (lower.includes('house') || lower.includes('cabin') || lower.includes('home')) {
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        voxels.push({ x, y: 0, z, color: '#78350f' });
        if (Math.abs(x) === 3 || Math.abs(z) === 3) {
          for (let y = 1; y <= 3; y++) {
            if (!(z === 3 && x === 0 && y <= 2)) {
              voxels.push({ x, y, z, color: '#d97706' });
            }
          }
        }
      }
    }
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        voxels.push({ x, y: 4, z, color: accentColor });
      }
    }
  } else if (lower.includes('rocket') || lower.includes('ship') || lower.includes('space')) {
    for (let y = 1; y <= 6; y++) {
      voxels.push({ x: 0, y, z: 0, color: '#f8fafc' });
      if (y <= 4) {
        voxels.push({ x: 1, y, z: 0, color: '#e2e8f0' });
        voxels.push({ x: -1, y, z: 0, color: '#e2e8f0' });
        voxels.push({ x: 0, y, z: 1, color: '#e2e8f0' });
        voxels.push({ x: 0, y, z: -1, color: '#e2e8f0' });
      }
    }
    voxels.push({ x: 0, y: 7, z: 0, color: '#ef4444' });
    voxels.push({ x: 0, y: 0, z: 0, color: '#f97316' });
    voxels.push({ x: 2, y: 1, z: 0, color: '#ef4444' });
    voxels.push({ x: -2, y: 1, z: 0, color: '#ef4444' });
  } else if (lower.includes('tree') || lower.includes('forest')) {
    for (let y = 0; y < 5; y++) voxels.push({ x: 0, y, z: 0, color: '#78350f' });
    for (let x = -2; x <= 2; x++) {
      for (let y = 4; y <= 6; y++) {
        for (let z = -2; z <= 2; z++) {
          if (Math.abs(x) + Math.abs(z) <= 3) {
            voxels.push({ x, y, z, color: accentColor });
          }
        }
      }
    }
  } else {
    for (let x = -5; x <= 5; x++) {
      for (let z = -5; z <= 5; z++) {
        const height = Math.max(1, Math.floor(Math.sin(x * 0.4) * Math.cos(z * 0.4) * 2 + 2));
        for (let y = 0; y < height; y++) {
          voxels.push({ x, y, z, color: y === height - 1 ? accentColor : '#64748b' });
        }
      }
    }
  }

  return voxels;
};
