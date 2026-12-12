# SegService - Truco - API REST de borda do Jogo de Truco Paulista

Projeto de portifólio de back-end desenvolvido usando C++ e sqlite.

Esse serviço faz o papel de borda segura para chamadas da API do jogo.

## Tecnologias

C++ 26

Nes-lib

Openssl

SQLite3

## Arquitetura

Arquivo de rotas com os módulos se encontra no src/routes.cppm.

Inicialmente é necessário criar e logar com um usuário para acessar as
funcionalidades, sendo usado o sistema de tokens JWT após a autenticação que
deve ser informado a cada requisição dos módulos.

## API

A documentação Swagger da API pode ser acessada na URL /api-docs.

## Executando

Deve-se entrar na pasta `./build` e executar o script `run.sh` para compilar.

O servidor é https e escuta por padrão na porta 8001.

Para criar a base de dados é necessário executar o `rec/create-infra.sql`.
