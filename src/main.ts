import './styles.css';
import { Game } from './core/Game';
import { ShipStage } from './stages/ShipStage';
import { EntryStage } from './stages/EntryStage';
import { DescentStage } from './stages/DescentStage';
import { SurfaceStage } from './stages/SurfaceStage';
import { MoonSurfaceStage } from './stages/MoonSurfaceStage';
import { OrbitStage } from './stages/OrbitStage';
import type { Stage } from './core/Stage';

const game = new Game(document.getElementById('scene') as HTMLCanvasElement, document.getElementById('ui')!);

// The ship scene is expensive to build (planet textures), so it is built once and reused.
let ship: Stage | null = null;
game.register('ship', (g) => (ship ??= new ShipStage(g)));
game.register('entry', (g) => new EntryStage(g));
game.register('descent', (g) => new DescentStage(g));
game.register('orbit', (g) => new OrbitStage(g));
game.register('surface', (g) => (g.run?.world === 'moon' ? new MoonSurfaceStage(g) : new SurfaceStage(g)));

game.start();

// Exposed for debugging and automated playtests.
(window as unknown as { game: Game }).game = game;
