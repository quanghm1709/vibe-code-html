class Game2048 {
    constructor() {
        this.board = Array(4).fill().map(() => Array(4).fill(null));
        this.score = 0;
        this.bestScore = localStorage.getItem('2048-best-score') || 0;
        this.boardElement = document.getElementById('game-board');
        this.scoreElement = document.getElementById('score');
        this.bestScoreElement = document.getElementById('best-score');
        this.gameOverElement = document.getElementById('game-over');
        
        this.bestScoreElement.textContent = this.bestScore;
        this.init();
    }

    init() {
        this.addEventListeners();
        this.restart();
    }

    restart() {
        this.board = Array(4).fill().map(() => Array(4).fill(null));
        this.score = 0;
        this.updateScore();
        this.gameOverElement.style.display = 'none';
        this.clearBoard();
        this.addRandomTile();
        this.addRandomTile();
    }

    clearBoard() {
        const tiles = this.boardElement.querySelectorAll('.tile');
        tiles.forEach(tile => tile.remove());
    }

    addRandomTile() {
        const emptyCells = [];
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                if (!this.board[r][c]) emptyCells.push({ r, c });
            }
        }
        if (emptyCells.length > 0) {
            const { r, c } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            const val = Math.random() < 0.9 ? 2 : 4;
            this.board[r][c] = { val, element: this.createTileElement(r, c, val, true) };
        }
    }

    createTileElement(r, c, value, isNew = false) {
        const tile = document.createElement('div');
        tile.className = `tile tile-${value} ${isNew ? 'tile-new' : ''}`;
        tile.textContent = value;
        this.setTilePosition(tile, r, c);
        this.boardElement.appendChild(tile);
        return tile;
    }

    setTilePosition(element, r, c) {
        const top = 10 + r * (67.5 + 10);
        const left = 10 + c * (67.5 + 10);
        element.style.top = `${top}px`;
        element.style.left = `${left}px`;
    }

    updateScore() {
        this.scoreElement.textContent = this.score;
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            this.bestScoreElement.textContent = this.bestScore;
            localStorage.setItem('2048-best-score', this.bestScore);
        }
    }

    move(direction) {
        let moved = false;
        const traverseOrder = this.getTraverseOrder(direction);
        const vector = this.getVector(direction);

        // Clear merged flags
        this.prepareTiles();

        traverseOrder.x.forEach(r => {
            traverseOrder.y.forEach(c => {
                const tile = this.board[r][c];
                if (tile) {
                    const positions = this.findFarthestPosition({ r, c }, vector);
                    const next = positions.next;

                    if (next && this.withinBounds(next) && 
                        this.board[next.r][next.c] && 
                        this.board[next.r][next.c].val === tile.val && 
                        !this.board[next.r][next.c].mergedFrom) {
                        
                        // Merge
                        const mergedTile = {
                            val: tile.val * 2,
                            element: this.board[next.r][next.c].element,
                            mergedFrom: [tile, this.board[next.r][next.c]]
                        };

                        this.score += mergedTile.val;
                        
                        // Animate moving tile to target
                        this.setTilePosition(tile.element, next.r, next.c);
                        
                        // Small delay to let transition finish before updating element
                        const oldElement = tile.element;
                        const targetNext = next;
                        setTimeout(() => oldElement.remove(), 150);

                        // Update target element
                        const targetElement = mergedTile.element;
                        targetElement.textContent = mergedTile.val;
                        targetElement.className = `tile tile-${mergedTile.val} tile-merged`;
                        
                        this.board[targetNext.r][targetNext.c] = mergedTile;
                        this.board[r][c] = null;
                        moved = true;
                    } else if (positions.farthest.r !== r || positions.farthest.c !== c) {
                        // Move
                        this.board[positions.farthest.r][positions.farthest.c] = tile;
                        this.board[r][c] = null;
                        this.setTilePosition(tile.element, positions.farthest.r, positions.farthest.c);
                        moved = true;
                    }
                }
            });
        });

        if (moved) {
            this.updateScore();
            setTimeout(() => {
                this.addRandomTile();
                if (this.isGameOver()) {
                    this.gameOverElement.style.display = 'flex';
                }
            }, 100);
        }
    }

    prepareTiles() {
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                if (this.board[r][c]) {
                    this.board[r][c].mergedFrom = null;
                    this.board[r][c].element.classList.remove('tile-new', 'tile-merged');
                }
            }
        }
    }

    getTraverseOrder(direction) {
        const size = [0, 1, 2, 3];
        const order = { x: [...size], y: [...size] };
        if (direction === 'right') order.y.reverse();
        if (direction === 'down') order.x.reverse();
        return order;
    }

    getVector(direction) {
        const vectors = {
            up: { r: -1, c: 0 },
            down: { r: 1, c: 0 },
            left: { r: 0, c: -1 },
            right: { r: 0, c: 1 }
        };
        return vectors[direction];
    }

    findFarthestPosition(pos, vector) {
        let previous;
        do {
            previous = pos;
            pos = { r: previous.r + vector.r, c: previous.c + vector.c };
        } while (this.withinBounds(pos) && !this.board[pos.r][pos.c]);

        return {
            farthest: previous,
            next: pos
        };
    }

    withinBounds(pos) {
        return pos.r >= 0 && pos.r < 4 && pos.c >= 0 && pos.c < 4;
    }

    isGameOver() {
        // Check for empty cells
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                if (!this.board[r][c]) return false;
            }
        }
        // Check for merges
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                const tile = this.board[r][c];
                const vectors = [{r:1,c:0}, {r:0,c:1}];
                for (const v of vectors) {
                    const next = {r: r + v.r, c: c + v.c};
                    if (this.withinBounds(next)) {
                        const target = this.board[next.r][next.c];
                        if (target && target.val === tile.val) return false;
                    }
                }
            }
        }
        return true;
    }

    addEventListeners() {
        window.addEventListener('keydown', (e) => {
            switch(e.key) {
                case 'ArrowLeft': case 'a': case 'A': this.move('left'); break;
                case 'ArrowRight': case 'd': case 'D': this.move('right'); break;
                case 'ArrowUp': case 'w': case 'W': this.move('up'); break;
                case 'ArrowDown': case 's': case 'S': this.move('down'); break;
            }
        });

        window.addEventListener('keydown', (e) => {
            if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
            }
        });
        
        // Touch support
        let touchStartX, touchStartY;
        this.boardElement.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        this.boardElement.addEventListener('touchend', (e) => {
            if (!touchStartX || !touchStartY) return;
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = e.changedTouches[0].clientY - touchStartY;
            const absDx = Math.abs(dx);
            const absDy = Math.abs(dy);

            if (Math.max(absDx, absDy) > 10) {
                if (absDx > absDy) {
                    this.move(dx > 0 ? 'right' : 'left');
                } else {
                    this.move(dy > 0 ? 'down' : 'up');
                }
            }
        }, { passive: true });
    }
}
const game = new Game2048();
