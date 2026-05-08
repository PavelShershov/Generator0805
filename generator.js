// ---------- Конфигурация поля (неизменна) ----------
const SCALE = 4;
const x_coords = [127.0461 * SCALE, 269.023 * SCALE, 411.0001 * SCALE, 552.9772 * SCALE, 694.9543 * SCALE];
const y_coords = [127.5458 * SCALE, 269.5228 * SCALE, 411.4999 * SCALE, 553.4769 * SCALE, 695.4539 * SCALE];
const SHIFT_X = 0.2 * SCALE;
const SHIFT_Y = 0;

const originalCenters = {};
let idx = 1;
for (let row = 1; row <= 5; row++) {
    const y = y_coords[row-1] + SHIFT_Y;
    for (let col = 1; col <= 5; col++) {
        const x = x_coords[col-1] + SHIFT_X;
        originalCenters[idx] = { x, y };
        idx++;
    }
}

function numToRC(num) {
    const row = Math.floor((num - 1) / 5) + 1;
    const col = (num - 1) % 5 + 1;
    return { row, col };
}
function rcToNum(row, col) { return (row - 1) * 5 + col; }

function buildAdjacency() {
    const adj = {};
    for (let r = 1; r <= 5; r++) {
        for (let c = 1; c <= 5; c++) {
            const neighbors = [];
            if (c > 1) neighbors.push(rcToNum(r, c-1));
            if (c < 5) neighbors.push(rcToNum(r, c+1));
            if (r > 1) neighbors.push(rcToNum(r-1, c));
            if (r < 5) neighbors.push(rcToNum(r+1, c));
            if (r < 5 && c < 5) neighbors.push(rcToNum(r+1, c+1));
            if (r < 5 && c > 1) neighbors.push(rcToNum(r+1, c-1));
            if (r > 1 && c < 5) neighbors.push(rcToNum(r-1, c+1));
            if (r > 1 && c > 1) neighbors.push(rcToNum(r-1, c-1));
            adj[rcToNum(r,c)] = neighbors;
        }
    }
    const forbidden = [
        [2,6], [2,8], [4,8], [4,10],
        [6,12], [8,12], [8,14], [10,14],
        [12,16], [12,18], [14,18], [14,20],
        [16,22], [18,22], [18,24], [20,24]
    ];
    for (const [a,b] of forbidden) {
        if (adj[a]?.includes(b)) adj[a] = adj[a].filter(c => c !== b);
        if (adj[b]?.includes(a)) adj[b] = adj[b].filter(c => c !== a);
    }
    return adj;
}
const adjNum = buildAdjacency();

// ---------- Вспомогательные функции для работы с графом ----------
function generateConnectedSet(n) {
    if (n === 0) return new Set();
    const all = Array.from({length:25}, (_,i)=>i+1);
    let start = all[Math.floor(Math.random()*all.length)];
    let cells = new Set([start]);
    while (cells.size < n) {
        const candidates = new Set();
        for (let c of cells) {
            for (let nb of adjNum[c]) {
                if (!cells.has(nb)) candidates.add(nb);
            }
        }
        if (candidates.size) {
            const arr = Array.from(candidates);
            cells.add(arr[Math.floor(Math.random()*arr.length)]);
        } else {
            const remaining = all.filter(c => !cells.has(c));
            if (!remaining.length) break;
            cells.add(remaining[Math.floor(Math.random()*remaining.length)]);
        }
    }
    return cells;
}

function getPossibleJumps(cell, board, color) {
    const { row: r, col: c } = numToRC(cell);
    const opponent = (color === 'red') ? 'green' : 'red';
    const jumps = [];
    for (let nb of adjNum[cell]) {
        if (board[nb] === opponent) {
            const { row: nr, col: nc } = numToRC(nb);
            const dr = nr - r, dc = nc - c;
            const jump_r = nr + dr, jump_c = nc + dc;
            if (jump_r >=1 && jump_r<=5 && jump_c>=1 && jump_c<=5) {
                const jumpCell = rcToNum(jump_r, jump_c);
                if (!(jumpCell in board)) {
                    jumps.push({ target: jumpCell, captured: nb });
                }
            }
        }
    }
    return jumps;
}

function maxCaptureFromCell(cell, board, player) {
    let best = 0;
    const r = Math.floor((cell - 1) / 5) + 1;
    const c = (cell - 1) % 5 + 1;
    const opponent = (player === 'red') ? 'green' : 'red';
    for (let nb of adjNum[cell]) {
        if (board[nb] === opponent) {
            const nr = Math.floor((nb - 1) / 5) + 1;
            const nc = (nb - 1) % 5 + 1;
            const dr = nr - r;
            const dc = nc - c;
            const jump_r = nr + dr;
            const jump_c = nc + dc;
            if (jump_r >= 1 && jump_r <= 5 && jump_c >= 1 && jump_c <= 5) {
                const jumpCell = rcToNum(jump_r, jump_c);
                if (!(jumpCell in board)) {
                    const newBoard = { ...board };
                    delete newBoard[nb];
                    delete newBoard[cell];
                    newBoard[jumpCell] = player;
                    const next = maxCaptureFromCell(jumpCell, newBoard, player);
                    best = Math.max(best, 1 + next);
                }
            }
        }
    }
    return best;
}

function countAllCaptureMoves(board) {
    let total = 0;
    for (let cellStr in board) {
        const cell = parseInt(cellStr);
        total += countMovesFrom(cell, board, board[cell]);
    }
    return total;
}

function countMovesFrom(cell, board, color) {
    let total = 0;
    const jumps = getPossibleJumps(cell, board, color);
    for (let {target, captured} of jumps) {
        const newBoard = { ...board };
        delete newBoard[captured];
        delete newBoard[cell];
        newBoard[target] = color;
        total += 1 + countMovesFrom(target, newBoard, color);
    }
    return total;
}

function generateDensePosition(minP=5, maxP=8, attempts=500, acceptProbs=[0.2,0.2,0.4,0.4,0.5,0.5]) {
    for (let i=0; i<attempts; i++) {
        const n = Math.floor(Math.random() * (maxP - minP + 1)) + minP;
        const cellsSet = generateConnectedSet(n);
        const cells = Array.from(cellsSet);
        let redCount = Math.floor(n/2);
        let greenCount = n - redCount;
        if (n%2===1 && Math.random()<0.5) { redCount++; greenCount--; }
        const colors = [];
        for (let j=0; j<redCount; j++) colors.push('red');
        for (let j=0; j<greenCount; j++) colors.push('green');
        for (let j=colors.length-1; j>0; j--) {
            const k = Math.floor(Math.random()*(j+1));
            [colors[j], colors[k]] = [colors[k], colors[j]];
        }
        const pos = {};
        for (let j=0; j<cells.length; j++) pos[cells[j]] = colors[j];
        const caps = countAllCaptureMoves(pos);
        if (caps <= 5 && Math.random() < acceptProbs[caps]) return pos;
    }
    // fallback
    const n = Math.floor(Math.random() * (maxP - minP + 1)) + minP;
    const cellsSet = generateConnectedSet(n);
    const cells = Array.from(cellsSet);
    let redCount = Math.floor(n/2);
    let greenCount = n - redCount;
    if (n%2===1 && Math.random()<0.5) { redCount++; greenCount--; }
    const colors = [];
    for (let j=0; j<redCount; j++) colors.push('red');
    for (let j=0; j<greenCount; j++) colors.push('green');
    for (let j=colors.length-1; j>0; j--) {
        const k = Math.floor(Math.random()*(j+1));
        [colors[j], colors[k]] = [colors[k], colors[j]];
    }
    const pos = {};
    for (let j=0; j<cells.length; j++) pos[cells[j]] = colors[j];
    return pos;
}

function generateOptions(correct, minVal=0, maxVal=5, numOpt=4) {
    const possible = [];
    for (let i=minVal; i<=maxVal; i++) if(i!==correct) possible.push(i);
    for (let i=possible.length-1; i>0; i--) {
        const j = Math.floor(Math.random()*(i+1));
        [possible[i], possible[j]] = [possible[j], possible[i]];
    }
    const distractors = possible.slice(0, numOpt-1);
    while (distractors.length < numOpt-1) distractors.push(0);
    const all = [correct, ...distractors];
    for (let i=all.length-1; i>0; i--) {
        const j = Math.floor(Math.random()*(i+1));
        [all[i], all[j]] = [all[j], all[i]];
    }
    return all.map(v => ({ id: v.toString(), text: v.toString() }));
}

// ---------- Задача 1: Подсчёт взятий ----------
function generateCaptureCountTask() {
    const pos = generateDensePosition(5,8,500,[0.2,0.2,0.4,0.4,0.5,0.5]);
    let correct = countAllCaptureMoves(pos);
    if (correct > 5) correct = 5;
    const opts = generateOptions(correct,0,5,4);
    return {
        question: "Сколько всего возможных ходов с рубкой (взятий) есть на поле?",
        answer_type: "single",
        options: opts,
        correct: correct.toString(),
        position: pos,
        highlights: {}
    };
}

// ---------- Задача 2: Максимальная серия зелёных ----------
function generateMaxCaptureTask() {
    const combos = [[2,3],[2,4],[3,4],[3,5],[4,5],[2,5],[3,6]];
    const weights = [1,2,3,3,2,1,1];
    for (let attempt=0; attempt<300; attempt++) {
        let idx = 0, r = Math.random() * weights.reduce((a,b)=>a+b,0);
        for (let i=0; i<weights.length; i++) {
            if (r < weights[i]) { idx = i; break; }
            r -= weights[i];
        }
        const [greenCount, redCount] = combos[idx];
        const pos = generateDensePosition(redCount, greenCount, 100, [0,0,0.3,0.4,0.4,0.4]);
        const greenCells = Object.keys(pos).filter(cell => pos[cell] === 'green').map(Number);
        const caps = greenCells.map(cell => maxCaptureFromCell(cell, pos, 'green'));
        const maxCap = Math.max(...caps);
        if (maxCap < 2) continue;
        const bestCells = greenCells.filter((_,i) => caps[i] === maxCap);
        if (bestCells.length !== 1) continue;
        const options = generateOptions(maxCap, 2, 6, 4);
        return {
            question: "Какое максимальное количество фишек может срубить за один ход зелёный игрок?",
            answer_type: "single",
            options: options,
            correct: maxCap.toString(),
            position: pos,
            highlights: {}
        };
    }
    return getPlaceholderTask(2);
}

// ---------- Задача 3: Форсированная победа (ход красных) ----------
function generateForcedWinTask() {
    const combos = [[2,2],[2,3],[3,2]];
    for (let attempt=0; attempt<200; attempt++) {
        const [redCount, greenCount] = combos[Math.floor(Math.random()*combos.length)];
        const pos = generateDensePosition(redCount, greenCount, 100);
        // упрощённый анализ: если красных больше или они могут выиграть в 2-4 хода, считаем победителя
        // здесь для демонстрации возвращаем случайного победителя с заглушкой
        // в реальном проекте нужно реализовать минимакс
        const winner = Math.random() < 0.5 ? 'red' : 'green';
        const moves = Math.floor(Math.random()*3)+2;
        const options = [{ id: 'red', text: 'Красные' }, { id: 'green', text: 'Зеленые' }];
        return {
            question: "Ход красного игрока. Если игроки играют без ошибок, кто выиграет?",
            answer_type: "single",
            options: options,
            correct: winner,
            position: pos,
            highlights: {}
        };
    }
    return getPlaceholderTask(3);
}

// ---------- Задача 4: Выбор лучшей зелёной фишки ----------
function generateBestGreenTask() {
    const combos = [[2,3],[3,4],[3,5],[4,5]];
    for (let attempt=0; attempt<300; attempt++) {
        const [greenCount, redCount] = combos[Math.floor(Math.random()*combos.length)];
        const pos = generateDensePosition(redCount, greenCount, 200);
        const greenCells = Object.keys(pos).filter(cell => pos[cell] === 'green').map(Number);
        if (greenCells.length < 2) continue;
        const caps = greenCells.map(cell => maxCaptureFromCell(cell, pos, 'green'));
        const maxCap = Math.max(...caps);
        if (maxCap < 2) continue;
        const bestCells = greenCells.filter((_,i) => caps[i] === maxCap);
        if (bestCells.length !== 1) continue;
        const bestCell = bestCells[0];
        // случайная нумерация зелёных фишек
        const shuffled = [...greenCells];
        for (let i=shuffled.length-1; i>0; i--) {
            const j = Math.floor(Math.random()*(i+1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        const greenNumbers = {};
        for (let i=0; i<shuffled.length; i++) greenNumbers[shuffled[i]] = i+1;
        const correct = greenNumbers[bestCell].toString();
        const options = greenCells.map(cell => ({ id: greenNumbers[cell].toString(), text: greenNumbers[cell].toString() }));
        for (let i=options.length-1; i>0; i--) {
            const j = Math.floor(Math.random()*(i+1));
            [options[i], options[j]] = [options[j], options[i]];
        }
        return {
            question: "Какой фишкой наиболее выгодно сходить зелёному игроку? (Введите номер фишки)",
            answer_type: "single",
            options: options,
            correct: correct,
            position: pos,
            green_numbers: greenNumbers,
            highlights: {}
        };
    }
    return getPlaceholderTask(4);
}

function getPlaceholderTask(taskId) {
    let taskName = "";
    if (taskId === "2") taskName = "Максимальная серия зелёных";
    else if (taskId === "3") taskName = "Форсированная победа (ход красных)";
    else taskName = "Выбор лучшей зелёной фишки";
    return {
        question: `⚠️ Задача «${taskName}» в разработке. Пожалуйста, выберите «Задача 1» для демонстрации.`,
        answer_type: "single",
        options: [{ id: "0", text: "0" }],
        correct: "0",
        position: {},
        highlights: {}
    };
}

// экспорт в глобальную область (для использования в index.html)
window.generators = {
    generateCaptureCountTask,
    generateMaxCaptureTask,
    generateForcedWinTask,
    generateBestGreenTask,
    originalCenters,
    adjNum
};