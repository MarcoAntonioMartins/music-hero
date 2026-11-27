# Music Hero

Jogo de ritmo para o navegador. As notas descem por quatro pistas e você aperta a tecla certa quando elas chegam no círculo. Vem com duas músicas originais geradas na hora e também aceita uma música sua.

Não precisa instalar nada nem rodar build: é HTML, CSS e JavaScript puro, com o som feito pela Web Audio API.

## Como jogar

1. Abra o `index.html` no navegador.
2. Escolha a música e a dificuldade e clique em **Tocar!**

| Ação | Teclado | Toque |
|---|---|---|
| Pistas 1 a 4 | `D` `F` `J` `K` | Tocar na pista |
| Pausar | `Esc` ou `P` | Botão **Pausar** |

### Pontuação

| Acerto | Distância da nota | Pontos |
|---|---|---|
| Perfeito | até 50 ms | 300 |
| Boa | até 100 ms | 200 |
| Ok | até 150 ms | 100 |

- A cada 10 notas seguidas o multiplicador sobe, até **x4**. Se errar, ele volta para x1.
- No fim aparece uma nota de **S** a **D** pela precisão (S ≥ 95%, A ≥ 85%, B ≥ 70%, C ≥ 50%).
- As notas com brilho branco são da guitarra ou da melodia. Nas músicas do jogo, acertar toca a melodia (guitarra na Turbo Total, piano na Sexta Preguiçosa) e errar deixa um buraco no som.

## Músicas

| Música | Estilo |
|---|---|
| Sexta Preguiçosa | 90 BPM, lo-fi de café |
| Turbo Total | 138 BPM, eletrônica acelerada |

Essas duas são geradas pelo próprio código, sem nenhum arquivo de áudio.

### Usando uma música sua

Clique em **Usar uma música sua** e escolha um arquivo de áudio (MP3, WAV, M4A…). O jogo analisa o arquivo no próprio navegador, sem enviar nada para lugar nenhum: encontra a batida e a guitarra e monta a fase a partir delas. Em **A fase segue** você escolhe se as notas seguem **Tudo**, só a **Guitarra** ou só a **Batida**. Na sua música, errar abafa o som.

### Dificuldade

**Fácil**, **Normal** e **Difícil**. Quanto mais difícil, menos tempo você vê a nota antes de ela chegar.

## Sincronia

Se você acerta no som e o jogo diz que errou, ajuste a **Sincronia** no menu:

- notas chegando **antes** do som: aperte **+**;
- notas chegando **depois** do som: aperte **−**.

O ajuste fica salvo no navegador.

## O que fica salvo

Tudo fica no `localStorage` do navegador: a última música e dificuldade escolhidas, o ajuste de sincronia e o recorde de cada música em cada dificuldade.

## Arquivos

```
index.html   estrutura da página e menus
style.css    visual
script.js    lógica do jogo, geração das músicas e análise de áudio
```

## Autor

[MarcoAntonioMartins](https://github.com/MarcoAntonioMartins)
