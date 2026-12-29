## O que são realces e sombras

Um programa de edição pode deixar uma foto pronta mais clara ou mais escura, inteira ou em partes. A maioria dos programas oferece alguns destes controles:

- **Exposição** muda a foto inteira. Um passo de 1 significa o dobro ou a metade da luz (um ponto).
- **Realces** são as partes claras, como nuvens ou uma camisa branca.
- **Sombras** são as partes escuras, como o chão embaixo de uma árvore.
- **Brancos** define onde as partes mais claras viram branco puro.
- **Pretos** define onde as partes mais escuras viram preto puro.

O programa encontra essas partes pelo quanto são claras. Uma xícara branca e uma nuvem mudam juntas. Para mudar só uma delas, é preciso uma [edição com máscara](handbook:local-edits).

[[sliders]]

## O que muda quando você mexe nisso

**Exposição.** Para cima, tudo fica mais claro, e as partes claras podem chegar ao branco. Para baixo, tudo fica mais escuro, e as partes escuras afundam no preto.

**Realces para baixo, sombras para cima.** Os dois extremos vão em direção ao meio. Dá para ver mais no céu e embaixo das árvores, e a foto parece ter menos contraste.

**Brancos para cima, pretos para baixo.** Os dois extremos se afastam. A foto parece mais forte, e os detalhes somem nas pontas.

Os nomes e os sentidos variam. No darktable, um número maior deixa os realces mais claros. No NX Studio, da Nikon, o controle se chama Highlight Protection (proteção dos realces), e um número maior os deixa mais escuros. No Affinity, Brightness (brilho) muda principalmente os tons médios.

## O que isso custa

- Sombras mais claras mostram o ruído que têm. Os pontinhos já estavam lá, escuros demais para serem notados. Também podem aparecer faixas (banding).
- O branco puro e o preto puro não guardam detalhes. Manchas brancas (realces estourados), quando escurecidas, viram um cinza uniforme. O artigo sobre o [histograma](handbook:histogram-and-clipping) mostra isso.
- Um [arquivo RAW](handbook:raw-and-jpeg) costuma ter mais margem para essas mudanças do que um JPEG.
- Algumas ferramentas, quando levadas longe demais, deixam um brilho ao longo dos contornos (halos). O manual do darktable avisa sobre isso na ferramenta de sombras e realces.

[[specks]]

## O que os estudos encontraram

[Em um projeto](https://people.csail.mit.edu/vladb/photoadjust/db_imageadjust.pdf), cinco estudantes de fotografia ajustaram, cada um, os tons das mesmas 5.000 fotos. O pedido era que as imagens ficassem agradáveis, como um cartão-postal. As versões deles muitas vezes foram diferentes. Em uma das fotos, os resultados iam de um clima de pôr do sol a uma luz comum de dia, e os autores escreveram que não existe uma única resposta boa.

[Em um estudo de 2006](https://doi.org/10.2352/j.imagingsci.technol.%282006%2950:4%28320%29), 30 pessoas deram notas a oito fotografias de [Ansel Adams](https://www.moma.org/collection/works/52135). O contraste tinha sido mudado só nas sombras, só nos tons médios ou só nos realces. As fotos sem mudança receberam as notas mais altas, em média 3,9 de 5. As mudanças nas sombras receberam 3,1, e as mudanças nos realces, 2,6.

[Em outro estudo, 20 pessoas](https://www.cg.tuwien.ac.at/research/publications/2008/CADIK-2008-EHD/CADIK-2008-EHD-Preprint.pdf) julgaram a qualidade de diferentes versões, feitas por computador, de três cenas reais de contraste muito forte. Dez delas podiam comparar com a cena real. Os autores concluem que a luminosidade geral, o contraste e a cor pesaram muito mais do que os detalhes nos lugares mais escuros e mais claros. No cálculo deles, o contraste e a cor contaram muito, os detalhes contaram pouco, e a luminosidade não teve efeito próprio. O mesmo artigo descreve [um trabalho anterior](https://doi.org/10.2352/cic.2005.13.1.art00002), de outros autores, em que os detalhes visíveis nas sombras andavam junto com o que as pessoas preferiam. Esse trabalho anterior não foi lido para este texto.

## Para experimentar

- Pegue uma foto com céu claro e chão escuro. Leve um controle de cada vez até os dois extremos e depois devolva-o ao lugar.
- Deixe as sombras muito mais claras e olhe para elas em tamanho real. Depois veja a foto inteira em um celular.
- Edite a mesma foto duas vezes, com um dia de intervalo, sem olhar para a primeira versão. Compare as duas.
