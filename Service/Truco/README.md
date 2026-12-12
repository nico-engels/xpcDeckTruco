# xpcDeckTruco - Truco - API REST de Jogo de Truco Paulista

Projeto de portifólio de back-end desenvolvido usando Typescript e sqlite.
Usando arquitetura de microserviços para melhor separação da lógica de negócio e
persistência com a apresentação consumindo os endpoints disponibilizados.

Desenvolvido o jogo de Truco Paulista popularmente jogado no sul com o baralho de
40 cartas ([Ref](https://pt.wikipedia.org/wiki/Truco#Truco_paulista)). Implementado
os módulos de autenticação e o motor do jogo, aplicando as regras do Truco: sistema
de pontuação, distribuição de cartas, máquina de estados da mão sendo jogada e
encerramento do jogo.

## Tecnologias

Typescript 6

Node 26

TypeORM 1.1

better-sqlite3 12

Swagger 5

## Arquitetura

Arquivo de rotas com os módulos se encontra no src/index.ts.

Inicialmente é necessário criar e logar com um usuário para acessar as
funcionalidades, sendo usado o sistema de tokens JWT após a autenticação que
deve ser informado a cada requisição dos módulos.

Para o mapeamento objeto relacional utilizado TypeORM. Na base de dados utilizado
o sqlite para o controle de usuários e o histórico de jogos, mãos e rodadas.

## API

A documentação Swagger da API pode ser acessada na URL /api-docs.

## Executando

O servidor é http e escuta por padrão na 7701 (http). Pode ser customizado pela env HTTP_PORT.

Para criar a base de dados é necessário executar `npm run schema-sync`.

Criar a pasta ./rec/log para o registro das requisições recebidas.
