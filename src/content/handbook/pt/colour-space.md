## O que são o espaço de cor e a profundidade de bits

Um arquivo de foto guarda cada cor como três números: vermelho, verde e azul. O espaço de cor diz que cores reais esses números representam. Ele funciona como uma caixa de tintas: uma caixa maior tem cores mais fortes.

- sRGB é o que a web toma como padrão, e telas, impressoras e programas o aceitam amplamente.
- Adobe RGB vai mais longe, sobretudo no verde. Muitas câmeras o oferecem ao lado do sRGB.
- Display P3 vai mais longe no verde e no vermelho. É típico das telas mais novas com uma gama ampla de cores.

Segundo uma das formas de medir o tamanho, o Display P3 contém cerca de 50% mais cores que o sRGB, e o Adobe RGB, cerca de 60% mais.

A profundidade de bits é o número de degraus entre nada de uma cor e toda ela. Com 8 bits, há 256 degraus para cada uma das três cores; com 10 bits, 1.024; com 12 bits, 4.096; e com 14 bits, 16.384. Um JPEG comum tem 8. Os arquivos HEIF da Sony A7 IV têm 10. Os [arquivos RAW](handbook:raw-and-jpeg) têm muitas vezes 12 ou 14.

## O que muda quando você mexe nisso

**O espaço.** Os mesmos números significam cores diferentes em espaços diferentes. Uma pequena anotação dentro do arquivo (perfil de cor) diz ao programa que espaço foi usado. Um navegador trata uma foto sem essa anotação como sRGB. Quando uma foto em Adobe RGB é lida assim, as cores parecem mais fracas.

[[flower]]

**A profundidade de bits.** Em um céu liso, degraus de menos transformam uma mudança gradual em faixas (banding). Edições fortes afastam os degraus, por isso podem surgir faixas em um arquivo que antes parecia liso. O grão e o ruído escondem os limites entre elas.

[[bands]]

## O que isso custa

- Um espaço mais amplo precisa de uma tela, uma impressora e programas que o entendam. A Canon e a Nikon sugerem o Adobe RGB para impressão comercial. Para o uso normal, a Canon recomenda o sRGB, e a Nikon o indica para impressão e exibição em geral.
- A câmera pode deixar o perfil de fora. O manual da Canon diz isso sobre as fotos em Adobe RGB, cujos nomes de arquivo começam com “_”.
- Em 8 bits, um espaço mais amplo espalha os mesmos 256 degraus por uma distância maior.
- Mais bits deixam os arquivos maiores. A Sony A7 IV salva RAW com 14 bits, mas com 12 no disparo contínuo com RAW compactado.
- Passar um JPEG pronto para um espaço mais amplo ou para 16 bits não traz de volta as cores nem os degraus perdidos.

Em um arquivo RAW, o espaço ainda está em aberto. Ele é escolhido quando a foto é [exportada](handbook:export).

## O que os estudos encontraram

[Em um experimento, 9 pessoas](https://www.cl.cam.ac.uk/~gd355/publications/hvei19_paper.pdf) olharam para padrões lisos, cinza e coloridos, em um headset de realidade virtual. Quanto mais escuro o padrão, mais bits ele precisava para que as faixas desaparecessem. Para o cinza em sRGB, o gráfico do artigo mostra cerca de 7,7 bits para o padrão mais claro e cerca de 9,6 para o mais escuro.

[Em outro, 23 pessoas](https://arxiv.org/abs/2102.00079) que sabiam como são essas faixas avaliaram 86 vídeos curtos, todos em 8 bits. As notas cobriram a maior parte da escala entre invisível e impossível de assistir.

Nenhum dos dois experimentos usou fotos. Não foi encontrado nenhum estudo que comparasse as mesmas fotos em sRGB e em Adobe RGB.

## Para experimentar

- Procure o espaço de cor no menu da sua câmera e veja qual está selecionado.
- Exporte duas vezes uma foto RAW de um verde ou vermelho forte, em sRGB e em Adobe RGB. Abra as duas em um navegador, na galeria do celular e no seu programa de edição.
- Fotografe um céu limpo ao anoitecer em RAW e JPEG. Aumente muito o contraste nos dois e procure faixas.
