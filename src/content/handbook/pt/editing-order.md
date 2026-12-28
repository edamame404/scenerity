## O que é a edição não destrutiva

Muitos programas de fotografia não mexem no arquivo original. Eles salvam uma lista de mudanças, como “mais claro neste tanto, cortada aqui”, e mostram a foto com a lista aplicada (edição não destrutiva). Você pode retirar uma das mudanças um ano depois.

Outros programas gravam as mudanças na própria imagem. Nesse caso, uma cópia feita antes da primeira mudança mantém aberto o caminho de volta.

[[steps]]

## Cópias e versões

- **Uma cópia do arquivo** funciona em qualquer programa e ocupa de novo todo o espaço dele.
- **Uma segunda versão** dentro de um programa muitas vezes é só outra lista para o mesmo original. O programa darktable funciona assim.
- **Voltar atrás.** O app Fotos do Mac guarda o original e tem um comando que volta a ele (Reverter ao Original).

## O que muda quando você troca a ordem

**Em programas com lista**, muitas vezes é o programa que decide em que ordem as mudanças são aplicadas. Um guia do Lightroom Classic diz que o resultado é o mesmo, seja qual for o controle que você mexer primeiro, com uma pequena exceção para a remoção de manchas. No darktable, você pode mudar os passos de lugar, e a foto muda. O manual dele desaconselha isso à maioria dos usuários.

**Em programas que mudam a imagem diretamente**, cada passo trabalha com o que o anterior deixou. Um passo posterior não consegue trazer de volta os detalhes de nuvens que viraram branco puro.

[[swapped]]

Um dos caminhos vai do grande para o pequeno: o [corte](handbook:cropping), o [brilho](handbook:tone-sliders), a [cor da luz](handbook:white-balance-in-editing), depois cores isoladas, partes isoladas e a [nitidez](handbook:sharpening). Também dá para começar pela cor ou cortar só no fim.

## Uma edição para uma série

Muitos programas podem copiar a lista de uma foto para outras. Assim, fotos de um mesmo lugar e de uma mesma hora ficam parecidas entre si. A mesma lista pode agir de outro jeito em uma foto mais escura ou mais clara.

[[series]]

Algumas mudanças podem ficar para trás. O app Fotos do Mac não copia o corte nem o que foi feito com a ferramenta de retoque, e o darktable deixa de fora o balanço de brancos, a não ser que você o selecione.

## O que isso custa

- A lista muitas vezes fica ao lado da foto ou na biblioteca do próprio programa. Se ela se perde, o original continua lá e o trabalho some.
- Outro programa pode não entender a lista. Para mostrar o resultado em outro lugar, você [salva uma imagem pronta](handbook:export).

## Anotar o motivo

Um programa se lembra do que você mudou. Ele não sabe por quê. Bastam algumas palavras: “céu mais escuro, para que os barcos apareçam primeiro”. Mais tarde você pode conferir se a mudança fez isso.

## O que se sabe sobre isso

Um livro didático on-line em um site do MIT põe a redução de ruído antes do aumento da nitidez, porque aumentar a nitidez reforça o ruído que sobrou.

[Pesquisadores compararam ordens](https://arxiv.org/abs/1905.02538v3) para três tarefas que um computador faz com os dados da câmera: tirar o ruído, acrescentar pixels e calcular as cores. Quando as tarefas eram feitas uma depois da outra, a ordem mudava a qualidade. Em uma rede neural que fazia tudo junto, ela importava muito menos. Foi lido apenas o resumo.

Não foi encontrado nenhum estudo que perguntasse se as pessoas preferem fotos editadas em uma ordem às editadas em outra.

## Para experimentar

- Edite uma foto e depois desligue as mudanças uma de cada vez. De qual delas você sente falta?
- Faça duas versões de uma foto por motivos diferentes e anote cada motivo antes de começar.
- Copie as mudanças de uma foto para outras cinco do mesmo dia. Anote quais delas precisam de outra coisa.
