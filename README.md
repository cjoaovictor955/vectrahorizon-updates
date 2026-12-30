# VectraHorizon

[**↓ Baixar para Windows x64 · 1.9.1 · 3,62 MB**](https://github.com/cjoaovictor955/vectrahorizon-updates/releases/download/v1.9.1/VectraHorizon-1.9.1-x64.msi) · [Verificar o MSI](https://cjoaovictor955.github.io/vectrahorizon-updates/verificar/) · [Código-fonte](https://github.com/cjoaovictor955/vectrahorizon)

O VectraHorizon é um navegador minimalista para Windows. A interface é nativa e as abas em espera só carregam quando você precisa delas. O projeto usa Rust, C++ e WebView2 para exibir sites completos.

[Site oficial](https://cjoaovictor955.github.io/vectrahorizon-updates/) · [Novidades](#novidades) · [Versões anteriores](versoes/) · [Licença MIT](LICENSE)

## Instalação

Baixe a versão 1.9.1 pelo GitHub. O canal automático acompanha a publicação no GitHub Pages. A instalação é feita na sua conta do Windows.

1. Salve seu trabalho e feche todas as janelas do VectraHorizon, inclusive os sites abertos como aplicativos.
2. Abra `VectraHorizon-1.9.1-x64.msi` e siga as instruções. Se você já usa uma versão anterior instalada pelo MSI, o mesmo pacote atualiza a instalação da sua conta.
3. Abra **VectraHorizon** pelo menu **Iniciar**. A nova aba mostra a versão em uso.

> O certificado é autoassinado. O Windows pode avisar que o fornecedor é desconhecido. Mantenha o SmartScreen ativo. Se houver divergência ou dúvida sobre a origem, não execute o arquivo.

## Como conferir o download

[Verifique o instalador no navegador](https://cjoaovictor955.github.io/vectrahorizon-updates/verificar/). A página confere a assinatura do manifesto e compara o tamanho e o SHA-256 do arquivo no seu dispositivo. O MSI fica no seu computador.

Para uma segunda verificação, use o [script para Windows](https://github.com/cjoaovictor955/vectrahorizon/blob/main/tools/conferir_release.ps1). Ele também confere o certificado do MSI. Veja [os testes, as conexões externas e os limites das verificações](https://github.com/cjoaovictor955/vectrahorizon/blob/main/SECURITY.md).

<details>
<summary>Conferir a integridade do instalador</summary>

Se salvou na pasta Downloads, abra o PowerShell e execute

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath "$HOME\Downloads\VectraHorizon-1.9.1-x64.msi"
```

O SHA-256 da versão 1.9.1 é `03E86A66A1FE771CD5915AFCBB241E6D5339F41857C8ED62DEAE3A69CBFC09A3`. Se os valores não coincidirem, descarte o arquivo. Esse teste confere a cópia baixada. Para validar a identidade do editor, confirme o certificado por um canal independente.

</details>

## Novidades

### 1.9.1 · Interface e retomada de abas

- Os botões de janela dividem a linha das abas. Arraste a marca ou uma área livre para mover a janela. A largura padrão de cada aba agora é de 154 unidades lógicas.
- Em **Visual dos sites → Modo Moderno · Automático**, caixas de entrada compatíveis com o tema Larry do Roundcube ganham pastas e mensagens mais fáceis de distinguir. **Visual original** desfaz o tema sem recarregar.
- Em trocas entre páginas com os mesmos controles, a barra atualiza os títulos e o endereço sem redesenhar o fundo do campo inteiro. O navegador evita repintar um indicador de carga que já está visível e pode mostrar a aba de confirmação antes de restaurar a meta de memória da anterior.
- Durante um pedido de autorização reconhecido, o VectraFlux pode manter a aba acordada por até dois minutos. Isso pode usar mais memória durante a espera. Os filtros e as permissões continuam ativos.

### 1.9.0 · Abas, leitura e desempenho

- Clique com o botão direito em uma aba para mover o grupo inteiro ao início ou ao fim. As abas fixadas ficam na frente.
- Em Trabalho, use Ctrl+F e escolha **Abrir em espera**. Só entram os resultados que ainda faltam na janela. As páginas carregam quando você as seleciona.
- Experimente **Modo Moderno · Leitura** para aumentar o texto e o espaçamento na aba atual.
- Downloads distingue espera, finalização e arquivo salvo. O vídeo em janela respeita o intervalo de avanço ou retrocesso informado pelo controle de mídia.
- O VectraFlux ajusta a retomada de abas suspensas e a meta de memória de páginas sem foco. O AdBlock grava o índice de filtros sem criar uma segunda cópia completa.
- No menu da VectraVPN, a consulta à saída do WARP só fica disponível após verificar o proxy local. Se ele falhar, você pode tentar reconectar sem recarregar a página.
- No **Modo Jogo**, a opção experimental **Reduzir suavização do WebGL** troca 4× por 2× quando o site usa a suavização padrão testada. Pode poupar memória de vídeo e deixar bordas serrilhadas. Só aparece com o compositor compatível na série 159.0.4402 do WebView2. Reinicie o navegador e os aplicativos de site ao mudar a opção. Ela vem desligada.

### 1.8.1 · Segurança

- A 1.8.1 amplia o reconhecimento de downloads disfarçados e evita reabrir links com parâmetros de autenticação conhecidos.

### 1.8.0 · Abas e desempenho

- O VectraFlux 3.0 ajusta a suspensão das abas após visitas rápidas. O AdBlock evita duplicar as regras ao salvar o cache.
- Use Ctrl+Shift+A para procurar uma aba ou Ctrl+F em Trabalho para localizar links.
- Nos [testes de desenvolvimento](https://cjoaovictor955.github.io/vectrahorizon-updates/#memoria-180), a mediana de RAM caiu com uma e dez páginas e subiu na carga intensa de quatro segundos.

### 1.7.2 · Filtros de anúncios

- O AdBlock reconhece mais scripts de leilão de anúncios, incluindo variantes do Prebid e scripts de terceiros da Amazon e da Index Exchange.
- Espaços de anúncio marcados pelo site como não preenchidos podem ser ocultados mesmo quando surgem depois do carregamento. As exceções por site continuam valendo.
- A leitura de classes HTML ficou mais rápida na mediana dos seis cenários locais testados. A medição cobre essa etapa do filtro, sem incluir o carregamento da página inteira.
- O [Prisma](https://cjoaovictor955.github.io/vectrahorizon-updates/labs/seguranca/#comparar) compara filtros, permissões e tempos por etapa. O [Pulso](https://cjoaovictor955.github.io/vectrahorizon-updates/labs/desempenho/) mede a recuperação depois da carga.
- Para consultar o canal manualmente, abra **Configurações → Procurar atualização**.

## Desempenho e tecnologia

**1.9.1 · Segurança e funcionamento.** Consulte os [resultados das suítes de teste e da verificação do instalador](https://github.com/cjoaovictor955/vectrahorizon/blob/main/SECURITY.md#testes-da-191). As medições de desempenho abaixo pertencem a versões anteriores.

**1.8.0 · RAM e retomada de abas.** [Veja as medições com uma, quatro e dez abas](https://cjoaovictor955.github.io/vectrahorizon-updates/#memoria-180). A comparação foi entre duas compilações de desenvolvimento da mesma versão.

**1.6.2 · Comparação entre navegadores.** [Compare sete navegadores](https://cjoaovictor955.github.io/vectrahorizon-updates/#comparativo) com uma e dez abas em sites leves, vitrines da Apple Brasil e artigos da Wikipédia. A tabela distingue a Leitura Rust dos sites completos e inclui os três modos do VectraFlux. Consulte os [dados da rodada](dados/resultados.json) e o [histórico de testes](https://cjoaovictor955.github.io/vectrahorizon-updates/testes.html).

## Organizar e retomar abas

| Para fazer isso | Use este recurso |
| --- | --- |
| Comparar dois textos | Abra os sites em duas abas comuns. Clique com o botão direito na segunda aba e escolha **Dividir tela**. |
| Salvar um grupo de abas | Em **… → Trabalho → Novo projeto**, escolha a janela ou o grupo de abas e dê um nome ao projeto. O navegador guarda os links. Alterações em formulários ficam de fora. |
| Reabrir um projeto | No painel **Trabalho**, escolha o projeto e clique em **Abrir em espera**. Cada página que faltava na janela só carrega quando você seleciona a aba. |
| Ler um artigo | Em páginas compatíveis, clique no livro ao lado do endereço para abrir o texto. Clique novamente para voltar ao site completo. |

## Modo Jogo

* **Jogar nesta aba** mantém o jogo ativo e tenta suspender páginas em segundo plano.
* **Jogar fora do navegador** minimiza a janela e reduz o trabalho das abas em espera. Para sair, restaure a janela. As páginas estáticas liberadas podem recarregar. Use **Manter acordada** nas abas que não podem parar.
* **Economizar memória de vídeo** é experimental e aparece na série WebView2 `159.0.4402.x`. A economia gráfica também se aplica fora dos jogos. Se notar problemas de imagem, desmarque a opção e reinicie o navegador e os aplicativos de sites. O resultado depende do computador, do jogo e das outras abas.

## Próximas atualizações

A versão instalada consulta o canal de atualizações ao abrir o navegador, em geral uma vez por dia. Antes de instalar uma versão mais recente, o navegador verifica a assinatura das informações da atualização e confere se o instalador corresponde ao arquivo anunciado.

Um ponto verde no menu **…** indica que a atualização está pronta. **Atualizar ao fechar** vem ativado. Feche os aplicativos de site primeiro e a janela comum por último. Para adiar a instalação nessa sessão, desmarque a opção. Se sua versão pedir a confirmação ao fechar, aceite a oferta ou use o instalador acima.

## Privacidade

O VectraHorizon não tem telemetria própria. No modo comum, o perfil local pode guardar cookies, histórico e arquivos temporários. A navegação privada não torna você anônimo para os sites ou para a rede.

Os sites completos usam o Microsoft Edge WebView2, que pode enviar dados de diagnóstico à Microsoft. O Microsoft Defender SmartScreen pode receber informações para avaliar sites e arquivos. A leitura de artigos fora do WebView2 não conta com essa verificação. As consultas de atualização revelam ao servidor o endereço IP e os arquivos solicitados.

## Sobre este repositório

O GitHub mostra principalmente HTML, JavaScript e CSS aqui porque essas linguagens compõem o portal e os laboratórios. O navegador usa principalmente Rust e C++. [Consulte as linguagens do navegador](https://github.com/cjoaovictor955/vectrahorizon#linguagens-do-navegador).

Este é o canal de distribuição do VectraHorizon. Ele reúne os instaladores e o arquivo assinado [`latest.vhu`](https://cjoaovictor955.github.io/vectrahorizon-updates/latest.vhu), que o navegador usa para identificar a versão disponível. O [repositório do navegador](https://github.com/cjoaovictor955/vectrahorizon) contém o código em Rust e C++, o instalador, os testes e as instruções para compilar.

| Pasta | Conteúdo |
|---|---|
| [verificar/](verificar/) | Verificador local do instalador |
| [versoes/](versoes/) | Instaladores anteriores com tamanho e SHA-256 |
| [labs/](labs/) | [Prisma](labs/seguranca/) e [Pulso](labs/desempenho/) |
| [dados/](dados/) | Séries de testes em JSON e medições em ZIP |
| [assets/](assets/) | Imagens, fontes, estilos e scripts do portal |

O instalador atual e o manifesto assinado ficam na raiz para manter o endereço usado pelo atualizador.

## Licença

O [código original do navegador](https://github.com/cjoaovictor955/vectrahorizon) e os arquivos originais deste repositório usam a [licença MIT](LICENSE). Você pode copiar, modificar e redistribuir o software, inclusive comercialmente, mantendo o aviso de direitos autorais e o texto da permissão nas cópias ou partes substanciais. As dependências e os componentes de terceiros mantêm [suas próprias licenças](THIRD-PARTY-NOTICES.txt). O site usa [Manrope sob a SIL OFL](assets/manrope-LICENSE.txt).
