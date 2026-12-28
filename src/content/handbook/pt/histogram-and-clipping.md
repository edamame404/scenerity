## O que é o histograma

Imagine separar todos os pontinhos de uma foto (os pixels) pelo quanto são claros. Os pretos vão para a esquerda, os brancos para a direita, e o resto fica entre eles. Onde há muitos pixels, a pilha é alta. Esse gráfico é o histograma. Muitas câmeras o mostram na tela, e a maioria dos programas de edição também.

Ao ler o histograma, você vê quanto da foto tem cada tom. Ele não diz em que lugar da foto esses pixels estão.

[[tree]]

## Quando o detalhe se perde

Um arquivo de imagem tem um valor mais escuro e um mais claro. Quando uma área é mais clara que o valor mais claro, ela toda recebe o mesmo branco. Uma nuvem vira uma mancha lisa (realces estourados, em inglês clipping). O mesmo acontece no lado escuro, onde as sombras viram preto liso.

No gráfico, isso é uma pilha apertada contra uma borda. Uma pilha perto da borda é apenas clara ou escura. Uma pilha na borda pode ter perdido os detalhes.

## O que muda quando você mexe nisso

Mais luz leva o gráfico para a direita, menos luz, para a esquerda. Em uma cena com partes muito escuras e muito claras, as duas bordas podem estar cheias ao mesmo tempo, e aí mover o gráfico só troca uma pela outra. O artigo sobre [alcance dinâmico](handbook:dynamic-range) trata desse caso.

[[ends]]

Nenhuma forma é uma meta. A neve pende para a direita, uma rua à noite pende para a esquerda, a neblina faz um morro estreito no meio.

## Avisos na tela

Muitas câmeras também podem marcar os lugares na própria imagem.

- **Áreas piscando ou coloridas** marcam lugares quase brancos ou quase pretos. Na OM System OM-1 Mark II, você pode definir onde o aviso começa.
- **A zebra** desenha listras sobre as partes mais claras que um nível escolhido por você. Ela vem das câmeras de vídeo.

## O que isso custa

- Na maioria das câmeras, o gráfico e os avisos são feitos a partir da imagem pronta (JPEG). Um [arquivo RAW](handbook:raw-and-jpeg) ainda pode ter detalhes onde a câmera não mostra nenhum.
- Um gráfico só da luminosidade pode não mostrar que uma das cores chegou ao limite. Uma flor vermelha pode perder os detalhes enquanto o gráfico parece normal. Gráficos separados para vermelho, verde e azul mostram isso.
- Olhar para o gráfico tira os seus olhos da cena.

## Expor para a direita

Alguns fotógrafos dão o máximo de luz que conseguem sem perder as partes claras e escurecem a foto depois. Mais luz significa menos ruído nas sombras. O preço é um tempo mais longo ou uma abertura maior, um arquivo que no começo parece claro demais e o risco de perder uma área clara sem querer. Isso serve principalmente para arquivos RAW.

## O que os estudos encontraram

[Em um estudo, 24 pessoas](https://graphics.unizar.es/papers/CEIG08_exposure_low.pdf) julgaram 50 fotos de 10 cenas como escuras demais, corretas ou claras demais. Quanto mais pixels no valor máximo uma foto tinha, mais vezes as pessoas diziam que ela era clara demais. Com os pixels pretos, a relação era mais fraca. Os autores escreveram que o histograma sozinho não dá informação suficiente sobre a exposição de uma foto.

## Para experimentar

- Olhe para três fotos suas e desenhe no papel o gráfico que você espera. Depois abra o histograma.
- Fotografe uma nuvem clara e aumente a luz passo a passo, até o aviso aparecer. Compare as duas últimas fotos.
- Escureça uma foto de céu branco em um programa de edição e veja se aparece alguma coisa no céu.
