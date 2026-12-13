import * as THREE from 'three';

// Generated placeholder artwork (same look as the original scaffold). One texture is
// created per *project*, never per screen slot, so recycling never allocates.
export function createPlaceholderTexture(project, index) {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 640;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 900, 640);
  grad.addColorStop(0, '#edf3f4');
  grad.addColorStop(1, '#b9d4d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 900, 640);
  ctx.fillStyle = '#263b44';
  ctx.font = '600 42px Arial';
  ctx.fillText(project.category || 'PROJECT', 55, 85);
  ctx.font = '700 62px Arial';
  ctx.fillText(project.title || 'Untitled', 55, 260, 790);
  ctx.font = '28px Arial';
  ctx.fillStyle = '#62777e';
  ctx.fillText(String(index + 1).padStart(2, '0'), 55, 575);
  return new THREE.CanvasTexture(c);
}
