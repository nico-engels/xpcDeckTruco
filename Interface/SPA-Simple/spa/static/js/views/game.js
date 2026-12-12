import AbstractView from './abstractview.js';

export default class extends AbstractView {
  constructor(params) {
    super(params);

    this.setTitle('xpcDeckTruco | Jogo');
  }

  getHtml() {
    this.firstRun = true;
    this.firstRoundRun = true;

    return `
    <div id="all">
      <div id="header">
        <div id="player_2_name_round">
          <p id="player_2_name_p">-</p>
          <p id="player_2_round_p">#- > -</p>
        </div>
        <div id="header_area">
          <div id="player_2_cards">
            <div id="player_2_cards_1" class="card">
              <img id="player_2_cards_1_img" class="card-img" src="/static/img/Minicard_back.svg" />
            </div>
            <div id="player_2_cards_2" class="card">
              <img id="player_2_cards_2_img" class="card-img" src="/static/img/Minicard_back.svg" />
            </div>
            <div id="player_2_cards_3" class="card">
              <img id="player_2_cards_3_img" class="card-img" src="/static/img/Minicard_back.svg" />
            </div>
          </div>
          <div id="msg_area">
            <div id="msg">
              <textarea id="msg_text" readonly>> Carregando jogo...</textarea>
            </div>
          </div>
        </div>
      </div>
      <div id="middle">
        <div id="game_table">
          <div id="trump">
            <div id="trump_area">
              <div></div>
              <div>
                <div id="trump_card" class="card">
                  <img id="trump_card_img" class="card-img" src="" style="display: none"/>
                </div>
                <div id="trump_deck">
                  <img id="trump_deck_img" class="card-img" src="/static/img/Minicard_back.svg" />
                </div>
              </div>
              <div></div>
            </div>
          </div>
          <div id="turns">
            <div id="turns_area">
              <div id="turn_3" class="turn">
                <div>
                  <p class="turn-label">Rodada 3</p>
                </div>
                <div id="turn_3_cards" class="turn-cards">
                  <div id="turn_3_card_1" class="card turn-card">
                    <img id="turn_3_card_1_img" class="card-img" src="" style="display: none" />
                  </div>
                  <div id="turn_3_card_2" class="card turn-card">
                    <img id="turn_3_card_2_img" class="card-img" src="" style="display: none" />
                  </div>
                </div>
                <div></div>
              </div>
              <div id="turn_2" class="turn">
                <div>
                  <p class="turn-label">Rodada 2</p>
                </div>
                <div id="turn_2_cards" class="turn-cards">
                  <div id="turn_2_card_1" class="card turn-card">
                    <img id="turn_2_card_1_img" class="card-img" src="" style="display: none" />
                  </div>
                  <div id="turn_2_card_2" class="card turn-card">
                    <img id="turn_2_card_2_img" class="card-img" src="" style="display: none" />
                  </div>
                </div>
                <div></div>
              </div>
              <div id="turn_1" class="turn">
                <div>
                  <p class="turn-label">Rodada 1</p>
                </div>
                <div id="turn_1_cards" class="turn-cards">
                  <div id="turn_1_card_1" class="card turn-card">
                    <img id="turn_1_card_1_img" class="card-img" src="" style="display: none" />
                  </div>
                  <div id="turn_1_card_2" class="card turn-card">
                    <img id="turn_1_card_2_img" class="card-img" src="" style="display: none" />
                  </div>
                </div>
                <div></div>
              </div>
            </div>
          </div>
          <div id="score">
            <div></div>
            <div id="score_area">
              <div id="score_text">
                <p id="score_text_p2">-</p>
                <p id="score_text_x">x</p>
                <p id="score_text_p1">-</p>
                <p id="score_text_s">--</p>
              </div>
            </div>
            <div></div>
          </div>
        </div>
      </div>
      <div id="footer">
        <div id="player_1_controls">
          <div id="player_1_buttons">
            <div id="player_1_buttons_1">
              <button id="player_1_buttons_1_btn" class="btn" disabled>Sem ação</button>
            </div>
            <div id="player_1_buttons_2">
              <button id="player_1_buttons_2_btn" class="btn" disabled>Sem ação</button>
            </div>
            <div id="player_1_buttons_3">
              <button id="player_1_buttons_3_btn" class="btn" disabled>Sem ação</button>
            </div>
            <div id="player_1_buttons_4">
              <button id="player_1_buttons_4_btn" class="btn" disabled>Sem ação</button>
            </div>
          </div>
          <div id="player_1_cards">
            <div id="player_1_cards_1" class="card player1-card">
              <img id="player_1_cards_1_img" class="card-img" src="" style="display:none" />
            </div>
            <div id="player_1_cards_2" class="card player1-card">
              <img id="player_1_cards_2_img" class="card-img" src="" style="display:none" />
            </div>
            <div id="player_1_cards_3" class="card player1-card">
              <img id="player_1_cards_3_img" class="card-img" src="" style="display:none" />
            </div>
          </div>
        </div>
        <div id="player_1_name">
          <p id="player_1_name_p">-</p>
        </div>
      </div>
    </div>
    `;
  }

  async consumeApi(url, requestCfg) {

    if (this.expiresIn < new Date()) {
      const refreshReq = await fetch(
        '/api-truco/auth/refresh', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.jwtToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            refreshToken: this.refreshToken,
          }),
        },
      );

      if (refreshReq.status === 200) {
        const refreshResp = await refreshReq.json();

        sessionStorage.setItem('jwtToken', refreshResp.data.accessToken);
        sessionStorage.setItem('expireInToken', refreshResp.data.expiresIn);
        this.jwtToken = refreshResp.data.accessToken;
        this.expiresIn = refreshResp.data.expiresIn;
      }
    }

    if (!requestCfg) {
      requestCfg = { method: 'GET' };
    }

    if (!requestCfg.headers) {
      requestCfg.headers = { };
    }

    if (this.jwtToken) {
      requestCfg.headers['Authorization'] = `Bearer ${this.jwtToken}`;
    }

    if (['POST'].includes(requestCfg.method)) {
      requestCfg.headers['Content-Type'] = 'application/json';
    }

    const req = await fetch(url, requestCfg);
    const resp = await req.text();

    if (req.status === 401 || req.status === 403 || req.status === 404 || req.status === 409) {
      const msg = resp !== '' ? this.translateBr(JSON.parse(resp).data.message) : 'Erro (1)';
      document.getElementById('msg_text').value = `> ${msg}\n${document.getElementById('msg_text').value}`;
      throw msg;
    } else if (req.status === 200) {
      return JSON.parse(resp).data;
    }

    throw 'err';
  }

  translateBr(phrase) {
    switch (phrase) {
      case 'Not your turn!':          return 'Não é sua vez!';
      case 'Round already finished!': return 'Turno já finalizado!';
    }

    return 'Error 2';
  }

  mapCardArt(card) {
    const cardFmt = card.replace('♠', 'S').replace('♣', 'C').replace('♥', 'H').replace('♦', 'D');

    return `/static/img/Minicard_${cardFmt}.svg`;
  }

  playCardPage(card, playerOrd, round) {
    const cardSrc = this.mapCardArt(card);

    if (playerOrd === 1 && !this.readonly) {
      if (document.getElementById('player_1_cards_1_img').src.endsWith(cardSrc)) {
        document.getElementById('player_1_cards_1_img').style.display = 'none';
      } else if (document.getElementById('player_1_cards_2_img').src.endsWith(cardSrc)) {
        document.getElementById('player_1_cards_2_img').style.display = 'none';
      } else {
        document.getElementById('player_1_cards_3_img').style.display = 'none';
      }
    } else {
      document.getElementById(`player_${playerOrd}_cards_${round}_img`).style.display = 'none';
    }

    document.getElementById(`turn_${round}_card_${playerOrd}_img`).src = cardSrc;
    document.getElementById(`turn_${round}_card_${playerOrd}_img`).style.display = 'initial';
  }

  resetUI() {
    document.getElementById('turn_3_card_2_img').src = '';
    document.getElementById('turn_3_card_2_img').style.display = 'none';
    document.getElementById('turn_3_card_2_img').classList.remove(['turn-winner']);
    document.getElementById('turn_3_card_1_img').src = '';
    document.getElementById('turn_3_card_1_img').style.display = 'none';
    document.getElementById('turn_3_card_1_img').classList.remove(['turn-winner']);
    document.getElementById('turn_2_card_2_img').src = '';
    document.getElementById('turn_2_card_2_img').style.display = 'none';
    document.getElementById('turn_2_card_2_img').classList.remove(['turn-winner']);
    document.getElementById('turn_2_card_1_img').src = '';
    document.getElementById('turn_2_card_1_img').style.display = 'none';
    document.getElementById('turn_2_card_1_img').classList.remove(['turn-winner']);
    document.getElementById('turn_1_card_2_img').src = '';
    document.getElementById('turn_1_card_2_img').style.display = 'none';
    document.getElementById('turn_1_card_2_img').classList.remove(['turn-winner']);
    document.getElementById('turn_1_card_1_img').src = '';
    document.getElementById('turn_1_card_1_img').style.display = 'none';
    document.getElementById('turn_1_card_1_img').classList.remove(['turn-winner']);

    document.getElementById('player_2_cards_1_img').style.display = 'initial';
    document.getElementById('player_2_cards_2_img').style.display = 'initial';
    document.getElementById('player_2_cards_3_img').style.display = 'initial';

    document.getElementById('msg_text').value = `\n\n${document.getElementById('msg_text').value}`;

    this.enableActions([]);
  }

  enableActions(actions) {
    document.getElementById('player_1_buttons_1_btn').textContent = 'Sem ação';
    document.getElementById('player_1_buttons_1_btn').disabled = true;
    document.getElementById('player_1_buttons_1_btn').onclick = undefined;
    document.getElementById('player_1_buttons_2_btn').textContent = 'Sem ação';
    document.getElementById('player_1_buttons_2_btn').disabled = true;
    document.getElementById('player_1_buttons_2_btn').onclick = undefined;
    document.getElementById('player_1_buttons_3_btn').textContent = 'Sem ação';
    document.getElementById('player_1_buttons_3_btn').disabled = true;
    document.getElementById('player_1_buttons_3_btn').onclick = undefined;
    document.getElementById('player_1_buttons_4_btn').textContent = 'Sem ação';
    document.getElementById('player_1_buttons_4_btn').disabled = true;
    document.getElementById('player_1_buttons_4_btn').onclick = undefined;

    for (let i = 0; i < actions.length; i++) {
      const elem = document.getElementById(`player_1_buttons_${i + 1}_btn`);

      if (actions[i] === 'finishRound') {
        elem.textContent = 'Próxima mão';
        elem.disabled = false;
        elem.onclick = async () => {
          try {
            await this.consumeApi('/api-truco/round/end', {
              method: 'POST',
              body: JSON.stringify({
                roundId: this.roundId,
              }),
            });
          } catch (e) {
            if (e !== 'Turno já finalizado!') {
              throw e;
            }
          }

          clearInterval(this.interval);
          this.resetUI();
          this.firstRoundRun = true;
          await this.afterLoad();
        };
      } else if (actions[i] === 'Tr') {
        elem.textContent = 'Truco';
        elem.disabled = false;
        elem.onclick = async () => {
          await this.playAction('Tr');
          this.enableActions([]);
        };
      } else if (actions[i] === 'Sx') {
        elem.textContent = 'Seis';
        elem.disabled = false;
        elem.onclick = async () => {
          await this.playAction('Sx');
          this.enableActions([]);
        };
      } else if (actions[i] === 'Nn') {
        elem.textContent = 'Nove';
        elem.disabled = false;
        elem.onclick = async () => {
          await this.playAction('Nn');
          this.enableActions([]);
        };
      } else if (actions[i] === 'Tw') {
        elem.textContent = 'Doze';
        elem.disabled = false;
        elem.onclick = async () => {
          await this.playAction('Tw');
          this.enableActions([]);
        };
      } else if (actions[i] === 'Ys') {
        elem.textContent = 'Sim';
        elem.disabled = false;
        elem.onclick = async () => {
          await this.playAction('Ys');
        };
      } else if (actions[i] === 'No') {
        elem.textContent = 'Não';
        elem.disabled = false;
        elem.onclick = async () => {
          await this.playAction('No');
        };
      } else if (actions[i] === 'Gu') {
        elem.textContent = 'Desistir';
        elem.disabled = false;
        elem.onclick = async () => {
          await this.playAction('Gu');
        };
      }
    }
  }

  async loadGameInfo(gameId) {
    const gameInfo = await this.consumeApi(`/api-truco/game/info/${gameId}`);

    if (!gameInfo)
      return;

    this.player1 = gameInfo.player1;
    this.player2 = gameInfo.player2;
    this.roundId = gameInfo.lastRoundId;
    this.readonly = gameInfo.readonly;
    this.turnSeq = 0;
    this.finishedGame = false;

    let msg = '';
    let p1nameSuf = '';
    let p2nameSuf = '';

    if (!gameInfo.readonly) {
      p1nameSuf = ' (você)';
      p2nameSuf = ' (oponente)';
    } else {
      msg = '> Você não participa desse jogo. Modo de visualização.\n' + msg;
    }

    document.getElementById('player_2_name_p').innerText = `${gameInfo.player2}${p2nameSuf}`;
    document.getElementById('score_text_p2').innerText = gameInfo.player2Score;
    document.getElementById('player_1_name_p').innerText = `${gameInfo.player1}${p1nameSuf}`;
    document.getElementById('score_text_p1').innerText = gameInfo.player1Score;

    document.getElementById('player_2_round_p').innerText = `#${gameInfo.id} > ${gameInfo.lastRoundId}`;

    const optFmtDate = {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    };

    let msg_ret = '';
    if (gameInfo.winnerPlayer) {
      msg_ret += '> ';

      if (gameInfo.winnerPlayer === gameInfo.player1) {
        msg_ret += gameInfo.player1;
      } else {
        msg_ret += gameInfo.player2;
      }
      msg_ret += ' ganhou o jogo em ' + new Date(gameInfo.endPlay).toLocaleString('pt-BR', optFmtDate) + '.\n';

      this.finishedGame = true;
    }

    if (this.firstRun) {
      msg = '> Jogo iniciado em ' + new Date(gameInfo.startPlay).toLocaleString('pt-BR', optFmtDate) + '.\n' + msg;
    }

    document.getElementById('msg_text').value = `${msg}${document.getElementById('msg_text').value}`;

    return msg_ret;
  }

  async loadLastRound(gameId) {
    const lastRound = await this.consumeApi(`/api-truco/round/last/${gameId}`);

    if (!lastRound) return;

    let msg = `> Virou ${lastRound.trumpCard}.\n`;

    const srcImgTrumpCard = this.mapCardArt(lastRound.trumpCard);
    const imgTrumpCard = document.getElementById('trump_card_img');
    imgTrumpCard.src = srcImgTrumpCard;
    imgTrumpCard.style.display = 'initial';

    let srcImgCard;

    if (!this.readonly) {
      this.initialCards = lastRound.playerCards;
      this.roundId;

      srcImgCard = [this.mapCardArt(lastRound.playerCards[0]), this.mapCardArt(lastRound.playerCards[1]), this.mapCardArt(lastRound.playerCards[2])];
    } else {
      srcImgCard = ['/static/img/Minicard_back.svg', '/static/img/Minicard_back.svg', '/static/img/Minicard_back.svg'];
    }

    const imgCard = [
      document.getElementById('player_1_cards_1_img'),
      document.getElementById('player_1_cards_2_img'),
      document.getElementById('player_1_cards_3_img'),
    ];

    imgCard[0].src = srcImgCard[0];
    imgCard[1].src = srcImgCard[1];
    imgCard[2].src = srcImgCard[2];
    imgCard[0].style.display = 'initial';
    imgCard[1].style.display = 'initial';
    imgCard[2].style.display = 'initial';

    if (!this.readonly) {
      imgCard[0].classList.add('card-img-play');
      imgCard[1].classList.add('card-img-play');
      imgCard[2].classList.add('card-img-play');

      imgCard[0].onclick = async () => {
        await this.playCard(0);
      };
      imgCard[1].onclick = async () => {
        await this.playCard(1);
      };
      imgCard[2].onclick = async () => {
        await this.playCard(2);
      };
    }

    document.getElementById('score_text_s').innerText = `+${lastRound.score}`;

    msg += `> Inicia a mão ${(lastRound.starterPlayer == this.player1) ? this.player1 : this.player2 }.\n`;

    document.getElementById('msg_text').value = `${msg}${document.getElementById('msg_text').value}`;

    this.round = 1;
    this.cardsPlayed = 0;
    this.finishedRound = false;
    this.turnSeq = 0;

    return lastRound.id;
  }

  async loadLastRoundId(gameId) {
    const lastRound = await this.consumeApi(`/api-truco/round/last/${gameId}`);

    if (!lastRound) return;

    return lastRound.id;
  }

  async check(roundId) {
    const checkData = await this.consumeApi(`/api-truco/turn/check/${roundId}`);

    if (!checkData || (checkData.lastTurnSeq == this.turnSeq && !this.firstRun && !this.firstRoundRun))
      return;

    const actionsDesc = { Tr: 'TRUCO', Sx: 'SEIS', Nn: 'NOVE', Tw: 'DOZE' };
    const aswerDesc = { Ys: 'sim', No: 'não' };

    let player1Ord;
    let player2Ord;
    if (this.player1 == checkData.player1) {
      player1Ord = 1;
      player2Ord = 2;
    } else {
      player1Ord = 2;
      player2Ord = 1;
    }

    let msg = '';
    for (let i = this.turnSeq; i < checkData.lastTurnSeq; i++) {
      const t = checkData.turns[i];

      let log = `> ${t.player} `;

      if (actionsDesc[t.cardOrAction]) {
        log += `pediu ${actionsDesc[t.cardOrAction]}`;
      } else if (aswerDesc[t.cardOrAction]) {
        log += `respondeu ${aswerDesc[t.cardOrAction]}`;
      } else if (t.cardOrAction === 'Gu') {
        log += `desistiu da mão`;
      } else {
        log += `jogou ${t.cardOrAction}`;
        this.cardsPlayed++;

        let playerOrd;
        if (this.player1 == t.player) {
          playerOrd = 1;
        } else {
          playerOrd = 2;
        }

        this.playCardPage(t.cardOrAction, playerOrd, this.round);

        if (!(this.cardsPlayed % 2) && checkData.triTurnWinner[this.round - 1] !== undefined) {
          let winnerPlayer = '';
          if (checkData.triTurnWinner[this.round - 1] == this.player1) {
            log += ` e você ganhou a rodada ${this.round}`;
            document.getElementById(`turn_${this.round}_card_${player1Ord}_img`).classList.add('turn-winner');
          } else if (checkData.triTurnWinner[this.round - 1] == this.player2) {
            log += ` e você perdeu a rodada ${this.round}`;
            document.getElementById(`turn_${this.round}_card_${player2Ord}_img`).classList.add('turn-winner');
          } else {
            log += ` e a rodada ${this.round} deu empate`;
            document.getElementById(`turn_${this.round}_card_1_img`).classList.add('turn-winner');
            document.getElementById(`turn_${this.round}_card_2_img`).classList.add('turn-winner');
          }

          this.round++;
        }
      }

      msg = log + '.\n' + msg;

      this.turnSeq = t.seq;
    }

    document.getElementById('score_text_s').innerText = `+${checkData.score}`;

    this.enableActions([]);
    if (checkData.roundWinner) {
      let winnerPlayer = '';
      if (checkData.roundWinner == this.player1) {
        winnerPlayer = checkData.player1;
      } else {
        winnerPlayer = checkData.player2;
      }

      this.finishedRound = true;
      this.enableActions(['finishRound']);
      clearInterval(this.interval);

      msg = `> ${winnerPlayer} ganhou a mão valendo ${checkData.score} pontos.\n${msg}`;
    } else if (checkData.turns.length > 0) {
      if (checkData.nextPlayer == this.player1) {
        msg = `> É sua vez.\n${msg}`;
      }
    }

    if (!checkData.roundWinner && checkData.possibleActions) {
      this.enableActions(checkData.possibleActions);
    }

    document.getElementById('msg_text').value = `${msg}${document.getElementById('msg_text').value}`;
  }

  async playCard(which) {
    const playData = await this.consumeApi('/api-truco/turn/play', {
      method: 'POST',
      body: JSON.stringify({
        roundId: this.roundId,
        prevSeq: this.turnSeq,
        cardOrAction: this.initialCards[which],
      }),
    });

    if (!playData)
      return;

    document.getElementById('msg_text').value = document.getElementById('msg_text').value.replace('> É sua vez.\n', '');

    await this.check(this.roundId);
  }

  async playAction(which) {
    const playData = await this.consumeApi('/api-truco/turn/play', {
      method: 'POST',
      body: JSON.stringify({
        roundId: this.roundId,
        prevSeq: this.turnSeq,
        cardOrAction: which,
      }),
    });

    if (!playData) return;

    document.getElementById('msg_text').value = document.getElementById('msg_text').value.replace('> É sua vez.\n', '');

    await this.check(this.roundId);
  }

  async afterLoad() {
    if (!this.params.gameId)
      return;

    this.jwtToken = sessionStorage.getItem('jwtToken');
    this.refreshToken = sessionStorage.getItem('refreshToken');
    this.expiresIn = new Date(sessionStorage.getItem('expireInToken'));

    const lastMsg = await this.loadGameInfo(this.params.gameId);
    const lastRoundId = await this.loadLastRound(this.params.gameId);
    await this.check(lastRoundId);

    if (lastMsg) {
      document.getElementById('msg_text').value = `${lastMsg}${document.getElementById('msg_text').value}`;
    }

    if (this.finishedGame) {
      this.enableActions([]);
      return;
    }

    this.interval = setInterval(async () => {
      if (!this.finishedRound) {
        await this.check(lastRoundId);
      } else {
        clearInterval(this.interval);
      }
    }, 3000);

    if (this.firstRun) {
      this.firstRun = false;
    }

    if (this.firstRoundRun) {
      this.firstRoundRun = false;
    }
  }
}
