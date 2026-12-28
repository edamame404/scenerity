## Como funciona o sensor da câmera

O sensor da câmera é um chip que fica atrás da lente. A superfície dele é uma grade de minúsculos detectores de luz (fotodiodos). Enquanto a foto é feita, cada detector acumula carga elétrica, e mais luz dá mais carga. A carga é convertida em tensão, a tensão é amplificada, e a câmera anota o resultado em números. A Fujifilm X-T3 tem cerca de 26 milhões desses pontos (pixels).

Um detector só diz quanta luz chegou. Ele não sabe se a luz era vermelha ou verde.

[[grey]]

## De onde vem a cor

**Um filtro sobre cada ponto.** Cada detector fica embaixo de um filtro minúsculo que deixa passar principalmente luz vermelha, verde ou azul. A disposição mais comum é o padrão Bayer. Ele repete um quadrado de quatro: dois filtros verdes, um vermelho e um azul. O verde ganha dois porque os nossos olhos são mais sensíveis a essa parte da luz.

[[mosaic]]

**As duas que faltam.** Uma foto precisa das três cores em cada ponto, e só uma foi medida. As outras duas são calculadas a partir dos pontos em volta (demosaicing). Assim, em uma foto colorida comum, dois terços dos valores de cor são calculados.

No JPEG, quem faz isso é a câmera. Um [arquivo RAW](handbook:raw-and-jpeg) costuma guardar as medições, e o programa que o abre completa o resto. O [filme colorido](handbook:how-film-works) segue outro caminho: as camadas dele ficam uma sobre a outra, então cada lugar encontra as três cores.

## O que muda com outro padrão

**X-Trans.** A X-T3 e muitas outras câmeras Fujifilm usam um padrão de seis por seis pontos, com 20 verdes, 8 vermelhos e 8 azuis. Cada linha e cada coluna têm as três cores. A ideia é que um padrão menos regular entre em conflito com menos frequência com os padrões finos da cena. Esta descrição vem de um artigo de revista. Não foi possível abrir as páginas da própria Fujifilm sobre isso.

**Sem filtros de cor.** Algumas poucas câmeras são feitas só para preto e branco. Elas não têm cores a calcular.

**Três camadas.** Os sensores Foveon, usados pela Sigma, têm três camadas. Segundo o mesmo artigo, eles captam as três cores em cada ponto. Os dados da Sigma para a câmera sd Quattro dão às duas camadas de baixo um quarto dos pontos da camada de cima.

## O que isso custa

- O cálculo pode errar. Nesse caso, contornos finos ganham pontinhos coloridos ou ficam um pouco menos nítidos.
- [Padrões finos e regulares](handbook:patterns) podem produzir ondas coloridas que não estavam lá (moiré). Muitas câmeras têm sobre o sensor uma camada que borra a luz bem de leve para evitar isso, ao custo de um pouco de nitidez.
- O X-Trans é mais difícil de calcular. Segundo a revista, os primeiros programas borravam folhas e grama, e os mais novos resolveram isso em grande parte.
- Não há dois detectores exatamente iguais, e as diferenças aparecem como [ruído](handbook:noise-reduction-and-grain). A Canon descreve um modo de registrar esse ruído antes da foto e subtraí-lo.
- Um detector só comporta uma certa quantidade. O que acontece acima desse limite está em [claro e escuro no filme e no sensor](handbook:bright-and-dark-on-film).

## O que os estudos encontraram

Uma revisão de mais de setenta artigos comparou onze modos de calcular as cores que faltam. Em um conjunto conhecido de imagens da Kodak, a maioria se saiu bem. Em um segundo conjunto, com cores fortes que mudam depressa, a maioria se saiu claramente pior. Os autores compararam os resultados com as imagens originais por meio de cálculos e mostraram trechos ampliados. Eles não relatam nenhum teste com pessoas olhando as imagens. A revisão é da época das câmeras de 8 a 12 megapixels, por isso faltam nela os programas de hoje.

## Para experimentar

- Fotografe uma camisa de trama fina de várias distâncias. Amplie cada foto e procure ondas coloridas.
- Amplie uma foto até ver quadradinhos separados. Cada um tem uma cor completa, embora o sensor possa ter medido ali só uma parte dela.
- Se você tem um arquivo RAW, abra-o em dois programas e compare os galhos finos contra o céu.
