## O que é o balanço de brancos na edição

Lâmpadas, sol e sombra dão luz de cores diferentes, e a câmera decide qual delas tratar como branca. Essa decisão se chama [balanço de brancos](handbook:white-balance). Na edição, você pode tomá-la de novo e corrigir a cor.

A maioria dos programas oferece dois controles deslizantes. Um vai do azul ao laranja (temperatura), o outro, do verde ao rosa (tonalidade).

[[sliders]]

## O que muda quando você mexe nisso

**Temperatura.** Um número mais alto deixa a foto mais quente, um mais baixo, mais fria, o que pode tirar o amarelo que uma lâmpada deixa. O número é dado em [kelvin](handbook:kelvin-and-tint) e indica a luz que você quer cancelar. Números altos correspondem a uma luz azulada, por isso o programa acrescenta laranja.

**Tonalidade.** Este controle serve para um tom verde ou rosa (dominante de cor) que a temperatura não consegue tirar. No NX Studio e no darktable, valores mais altos acrescentam verde. Nos telhados acima, foi o contrário.

**Escolher um ponto neutro.** Com um conta-gotas, você clica em algo que é cinza na vida real. O programa então desloca a foto inteira até que esse ponto fique sem cor.

[[press]]

## RAW e JPEG

Um [arquivo RAW](handbook:raw-and-jpeg) guarda o que o sensor registrou, e o balanço de brancos fica salvo ao lado, como uma instrução. A Nikon diz que mudá-lo ao processar o RAW deixa os dados registrados como estavam.

Em um JPEG, a escolha já está misturada às cores. A câmera também já aplicou uma curva aos tons e jogou fora parte dos dados. Pequenas mudanças são possíveis, mas a ferramenta do NX Studio não aceita arquivos JPEG comuns.

## O que isso custa

- Uma cor pode chegar ao limite, e as diferenças dentro dela desaparecem. Na foto publicada do cisne, o vermelho está no limite em cerca de 11% das penas medidas. Em uma cópia de teste mais quente, que não aparece aqui, eram cerca de 78%.
- Os controles agem sobre a foto inteira. Com uma janela e uma lâmpada no mesmo quadro, uma delas conserva a sua cor, a não ser que você edite só essa parte com uma [máscara](handbook:local-edits).
- Deixar neutra uma coisa cinza também tira a luz do entardecer ou o brilho de uma lâmpada que você talvez queira manter.

## Um só ajuste para uma série

Quando as fotos foram feitas sob a mesma luz, você pode ajustar uma e copiar o ajuste para as outras. Se a câmera escolheu o balanço de brancos de novo a cada foto, um valor fixo para todos os arquivos RAW elimina esses saltos. Onde a própria luz mudou, essa mudança vai aparecer.

## O que se sabe sobre isso

[Um estudo de 2019](https://openaccess.thecvf.com/content_CVPR_2019/html/Afifi_When_Color_Constancy_Goes_Wrong_Correcting_Improperly_White-Balanced_Images_CVPR_2019_paper.html), de Afifi e outros, usou mais de 65.000 pares de imagens com o balanço errado e com o balanço certo. Imagens prontas são difíceis de corrigir, dizem os autores, porque a câmera muda as cores outra vez depois de definir o balanço de brancos, de modo desigual e diferente de um modelo para outro.

[Em um experimento de 2021](https://doi.org/10.2352/issn.2169-2629.2021.29.193) com uma pessoa sob luzes diferentes, o que as pessoas escolhiam dependia da cor do fundo ([luz mista](handbook:mixed-light)). [Em um estudo de 2016](https://doi.org/10.2352/issn.2470-1173.2016.13.iqsp-219) com oito tipos de luz, o branco de que as pessoas gostavam mudava com a luz e com o assunto.

[Em um estudo de 2009](https://doi.org/10.2352/cic.2009.17.1.art00037), as pessoas ajustaram a mesma foto de outro modo quando uma segunda, feita sob outra luz, era mostrada ao lado. Em cerca de 60% de 84 respostas, elas então deixaram ficar mais da dominante de cor.

Desses quatro estudos, só os resumos foram lidos. Os dois sobre o branco preferido não informam o número de pessoas.

## Para experimentar

- Leve a temperatura até as duas pontas e depois volte devagar. Olhe para outro lado por um minuto e então confira.
- Clique com o conta-gotas em três coisas que você acredita serem cinza. Compare os três resultados.
- Se a sua câmera consegue salvar RAW e JPEG juntos, faça a mesma mudança forte nos dois arquivos e olhe as partes mais claras.
