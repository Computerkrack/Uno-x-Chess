"use strict";

const game = new Chess();
const colors = ["red", "yellow", "green", "blue"];
const pieceSymbols = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟",
};
const pieceNames = {
  k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn",
};
const gameElement = document.querySelector("#game");
const boardElement = document.querySelector("#board");
const statusElement = document.querySelector("#status");
const moveCountElement = document.querySelector("#move-count");
const drawButton = document.querySelector("#draw-card");
const latestCardElement = document.querySelector("#latest-card");
const pulledCardsElement = document.querySelector("#pulled-cards");
const variantElement = document.querySelector("#variant");
const themeElement = document.querySelector("#theme");
const rotateInterfaceElement = document.querySelector("#rotate-interface");
const holdings = {
  w: document.querySelector("#white-holding"),
  b: document.querySelector("#black-holding"),
};

const savedTheme = localStorage.getItem("uno-chess-theme");
if (["classic", "forest", "midnight"].includes(savedTheme)) {
  themeElement.value = savedTheme;
}
const savedVariant = localStorage.getItem("uno-chess-variant");
if (["A", "B"].includes(savedVariant)) variantElement.value = savedVariant;
rotateInterfaceElement.checked = localStorage.getItem("uno-chess-rotate-interface") === "true";

let deck = makeDeck();
let pulledCards = [];
let currentPlayer = "w";
let orientation = "w";
let activeMoves = 0;
let selectedSquare = null;
let legalDestinations = [];
let movedPieces = new Set();
let pieceIds = {};
let pendingNumberCard = null;
let gameOver = false;
let blockedByTbd = false;
let winner = null;

function makeDeck() {
  const cards = [];
  for (const color of colors) {
    cards.push({ color, value: "0" });
    for (let number = 1; number <= 9; number += 1) {
      cards.push({ color, value: String(number) }, { color, value: String(number) });
    }
    for (const value of ["Skip", "Reverse", "+2"]) {
      cards.push({ color, value }, { color, value });
    }
  }
  for (let index = 0; index < 4; index += 1) {
    cards.push({ color: "wild", value: "Wild" }, { color: "wild", value: "+4" });
  }
  for (let index = cards.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(Math.random() * (index + 1));
    [cards[index], cards[otherIndex]] = [cards[otherIndex], cards[index]];
  }
  return cards;
}

function assignPieceIds() {
  pieceIds = {};
  let nextId = 0;
  const rows = game.board();
  for (let row = 0; row < rows.length; row += 1) {
    for (let column = 0; column < rows[row].length; column += 1) {
      if (rows[row][column]) {
        const square = `${"abcdefgh"[column]}${8 - row}`;
        pieceIds[square] = `piece-${nextId}`;
        nextId += 1;
      }
    }
  }
}

function colorName(color) {
  return color === "w" ? "White" : "Black";
}

function cardLabel(card) {
  return card.color === "wild" ? card.value : `${card.color} ${card.value}`;
}

function cardClass(card) {
  return `card-${card.color}`;
}

function createCardChip(card, extraClass = "") {
  const element = document.createElement("span");
  element.className = `card-chip ${cardClass(card)} ${extraClass}`.trim();
  element.textContent = cardLabel(card);
  return element;
}

function renderBoard() {
  boardElement.replaceChildren();
  const rows = game.board();
  const rowOrder = orientation === "w" ? [...Array(8).keys()] : [...Array(8).keys()].reverse();
  const columnOrder = orientation === "w" ? [...Array(8).keys()] : [...Array(8).keys()].reverse();

  for (const rowIndex of rowOrder) {
    for (const columnIndex of columnOrder) {
      const piece = rows[rowIndex][columnIndex];
      const squareName = `${"abcdefgh"[columnIndex]}${8 - rowIndex}`;
      const square = document.createElement("button");
      square.type = "button";
      square.className = `square ${(rowIndex + columnIndex) % 2 === 0 ? "light" : "dark"}`;
      square.setAttribute("role", "gridcell");
      square.setAttribute(
        "aria-label",
        piece ? `${squareName}, ${piece.color === "w" ? "white" : "black"} ${pieceNames[piece.type]}` : squareName,
      );
      square.dataset.square = squareName;
      if (selectedSquare === squareName) square.classList.add("selected");
      if (legalDestinations.includes(squareName)) square.classList.add("legal");
      if (piece) {
        const pieceElement = document.createElement("span");
        pieceElement.className = `piece ${piece.color === "w" ? "white" : "black"}`;
        pieceElement.setAttribute("aria-hidden", "true");
        pieceElement.textContent = pieceSymbols[piece.color + piece.type];
        square.append(pieceElement);
      }
      square.addEventListener("click", () => selectSquare(squareName));
      boardElement.append(square);
    }
  }
}

function renderPulledCards() {
  pulledCardsElement.replaceChildren();
  pulledCards.forEach((card) => pulledCardsElement.append(createCardChip(card)));
  if (pulledCards.length === 0) {
    latestCardElement.textContent = "No cards pulled yet";
    latestCardElement.className = "latest-card empty";
    return;
  }

  const latest = pulledCards[pulledCards.length - 1];
  latestCardElement.textContent = cardLabel(latest);
  latestCardElement.className = `latest-card ${cardClass(latest)}`;
}

function canUseUpgrade(card) {
  if (!pendingNumberCard || pendingNumberCard.value === "0") return false;
  return card.value === "+4"
    || (card.value === "+2" && card.color === pendingNumberCard.color);
}

function renderHoldings() {
  for (const player of ["w", "b"]) {
    const area = holdings[player];
    area.replaceChildren();
    for (const card of plusCards[player]) {
      const usable = player === currentPlayer
        && canUseUpgrade(card)
        && activeMoves > 0
        && !gameOver;
      const button = document.createElement("button");
      button.type = "button";
      button.className = `card-chip holding-card ${cardClass(card)}${usable ? " usable" : ""}`;
      button.textContent = cardLabel(card);
      button.disabled = !usable;
      button.setAttribute(
        "aria-label",
        `${cardLabel(card)}${usable ? ", available as a move upgrade" : ""}`,
      );
      button.addEventListener("click", () => useUpgrade(card));
      area.append(button);
    }
  }
}

function renderStatus() {
  if (gameOver) {
    statusElement.textContent = winner ? `${colorName(winner)} wins by checkmate.` : "Game over.";
  } else if (blockedByTbd) {
    statusElement.textContent = "Wild color effect: TBD — see the open questions in rules.md.";
  } else if (pendingNumberCard) {
    statusElement.textContent = `${colorName(currentPlayer)}: play your moves.`;
  } else if (game.in_check()) {
    statusElement.textContent = `${colorName(currentPlayer)} is in check — keep drawing until a card gives you moves.`;
  } else {
    statusElement.textContent = `${colorName(currentPlayer)} to draw.`;
  }

  moveCountElement.textContent = activeMoves > 0
    ? `${activeMoves} move${activeMoves === 1 ? "" : "s"} remaining this round.`
    : "";
  drawButton.disabled = gameOver || blockedByTbd || activeMoves > 0;
  renderHoldings();
}

function render() {
  document.documentElement.dataset.theme = themeElement.value;
  gameElement.classList.toggle(
    "rotated",
    rotateInterfaceElement.checked && currentPlayer === "b",
  );
  renderBoard();
  renderPulledCards();
  renderStatus();
}

function setChessTurn(color) {
  const fields = game.fen().split(" ");
  if (color !== game.turn()) fields[3] = "-";
  fields[1] = color;
  if (!game.load(fields.join(" "))) {
    throw new Error("Unable to update the active chess color.");
  }
}

function endTurn(nextPlayer = currentPlayer === "w" ? "b" : "w") {
  activeMoves = 0;
  pendingNumberCard = null;
  selectedSquare = null;
  legalDestinations = [];
  movedPieces = new Set();
  currentPlayer = nextPlayer;
  setChessTurn(currentPlayer);
  if (game.in_checkmate()) {
    gameOver = true;
    winner = currentPlayer === "w" ? "b" : "w";
  }
  render();
}

function drawCard() {
  if (drawButton.disabled || gameOver) return;
  if (deck.length === 0) {
    statusElement.textContent = "The deck is empty.";
    drawButton.disabled = true;
    return;
  }

  const card = deck.pop();
  pulledCards.push(card);
  const forcedToDraw = game.in_check();

  if (card.value === "+2" || card.value === "+4") {
    plusCards[currentPlayer === "w" ? "b" : "w"].push(card);
    if (forcedToDraw || variantElement.value === "A") {
      statusElement.textContent = `${cardLabel(card)} given to ${colorName(currentPlayer === "w" ? "b" : "w")}. Draw again.`;
      render();
      return;
    }
    endTurn();
    return;
  }

  if (/^[0-9]$/.test(card.value) && Number(card.value) > 0) {
    pendingNumberCard = card;
    activeMoves = Number(card.value);
    if (!forcedToDraw && card.value !== "0") movedPieces = new Set();
    render();
    return;
  }

  if (card.value === "Wild") {
    statusElement.textContent = "Wild color effect: TBD — see the open questions in rules.md.";
    blockedByTbd = true;
    render();
    return;
  }

  if (card.value === "Reverse") {
    orientation = orientation === "w" ? "b" : "w";
    const nextPlayer = game.turn();
    if (forcedToDraw) {
      statusElement.textContent = "Reverse flipped the board. Still in check — draw again.";
      render();
      return;
    }
    endTurn(nextPlayer);
    return;
  }

  if (forcedToDraw) {
    statusElement.textContent = `${cardLabel(card)} gives no moves while in check. Draw again.`;
    render();
    return;
  }

  endTurn();
}

const plusCards = { w: [], b: [] };

function useUpgrade(card) {
  if (!canUseUpgrade(card) || activeMoves <= 0 || gameOver) return;
  const playerCards = plusCards[currentPlayer];
  const cardIndex = playerCards.indexOf(card);
  if (cardIndex === -1) return;

  playerCards.splice(cardIndex, 1);
  activeMoves += card.value === "+2" ? 2 : 4;
  render();
}

function selectSquare(squareName) {
  if (activeMoves <= 0 || gameOver) return;

  if (selectedSquare && legalDestinations.includes(squareName)) {
    const movingPieceId = pieceIds[selectedSquare];
    const targetPieceId = pieceIds[squareName];
    const move = game.move({ from: selectedSquare, to: squareName, promotion: "q" });
    if (!move) return;

    delete pieceIds[selectedSquare];
    if (targetPieceId) delete pieceIds[squareName];
    pieceIds[squareName] = movingPieceId;
    if (move.san === "O-O" || move.san === "O-O-O") {
      const rank = currentPlayer === "w" ? "1" : "8";
      const rookFrom = `${move.san === "O-O" ? "h" : "a"}${rank}`;
      const rookTo = `${move.san === "O-O" ? "f" : "d"}${rank}`;
      const rookId = pieceIds[rookFrom];
      delete pieceIds[rookFrom];
      pieceIds[rookTo] = rookId;
      if (rookId) movedPieces.add(rookId);
    }
    movedPieces.add(movingPieceId);
    activeMoves -= 1;
    selectedSquare = null;
    legalDestinations = [];

    const gaveCheck = game.in_check();
    if (game.in_checkmate()) {
      gameOver = true;
      winner = currentPlayer;
      activeMoves = 0;
      render();
      return;
    }
    if (gaveCheck || activeMoves === 0) {
      const nextPlayer = currentPlayer === "w" ? "b" : "w";
      setChessTurn(nextPlayer);
      currentPlayer = nextPlayer;
      activeMoves = 0;
      pendingNumberCard = null;
      movedPieces = new Set();
    } else {
      setChessTurn(currentPlayer);
    }
    render();
    return;
  }

  const piece = game.get(squareName);
  if (!piece || piece.color !== currentPlayer || movedPieces.has(pieceIds[squareName])) {
    selectedSquare = null;
    legalDestinations = [];
    renderBoard();
    return;
  }

  selectedSquare = squareName;
  legalDestinations = game.moves({ square: squareName, verbose: true }).map((move) => move.to);
  renderBoard();
}

drawButton.addEventListener("click", drawCard);
variantElement.addEventListener("change", () => {
  localStorage.setItem("uno-chess-variant", variantElement.value);
  renderStatus();
});
themeElement.addEventListener("change", () => {
  localStorage.setItem("uno-chess-theme", themeElement.value);
  render();
});
rotateInterfaceElement.addEventListener("change", () => {
  localStorage.setItem("uno-chess-rotate-interface", String(rotateInterfaceElement.checked));
  render();
});
assignPieceIds();
render();
