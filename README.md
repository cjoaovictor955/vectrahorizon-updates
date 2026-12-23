# VectraHorizon

**Versão 1.7.2 · Windows 11 x64** &nbsp; [Página de download](https://cjoaovictor955.github.io/vectrahorizon-updates/) · [Notas da versão](#novidades) · [Licença MIT](LICENSE)

O VectraHorizon é um navegador para organizar pesquisas e retomar trabalhos. Você pode guardar as fontes de uma aula em um projeto, comparar duas páginas lado a lado e deixar os demais links em espera até precisar deles.

## Instalação

[**Baixar o VectraHorizon 1.7.2 para Windows x64**](https://cjoaovictor955.github.io/vectrahorizon-updates/VectraHorizon-1.7.2-x64.msi)

[Versões anteriores](versoes/) · [Notas de lançamento](https://github.com/cjoaovictor955/vectrahorizon-updates/releases) · [Histórico de testes](https://cjoaovictor955.github.io/vectrahorizon-updates/testes.html)

O instalador tem 3,50 MB. A versão 1.7.2 também chega pelo canal automático para instalações compatíveis.

1. Salve seu trabalho e feche todas as janelas do VectraHorizon, inclusive os sites abertos como aplicativos.
2. Abra `VectraHorizon-1.7.2-x64.msi` e siga as instruções. Se você já usa uma versão anterior instalada pelo MSI, o mesmo pacote atualiza a instalação da sua conta.
3. Abra **VectraHorizon** pelo menu **Iniciar**. A nova aba mostra a versão em uso.

> O instalador usa um certificado autoassinado. O Windows pode exibir um aviso ou bloquear a instalação. Em um computador da escola, peça à equipe de TI que valide o pacote antes de instalar.

<details>
<summary>Conferir a integridade do instalador</summary>

Se salvou na pasta Downloads, abra o PowerShell e execute

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath "$HOME\Downloads\VectraHorizon-1.7.2-x64.msi"
```

O SHA-256 da versão 1.7.2 é `E61E997C3EDE8DF9F086DAC43E8AA97FB5FAAB1BC8D3878E7127D466A13EDEEA`. Se os valores não coincidirem, descarte o arquivo. Esse teste confere a cópia baixada. Para validar a identidade do editor, confirme o certificado por um canal independente.

</details>

## Novidades

- O AdBlock reconhece mais scripts de leilão de anúncios, incluindo variantes do Prebid e scripts de terceiros da Amazon e da Index Exchange.
- Espaços de anúncio marcados pelo site como não preenchidos podem ser ocultados mesmo quando surgem depois do carregamento. As exceções por site continuam valendo.
- A leitura de classes HTML ficou mais rápida na mediana dos seis cenários locais testados. A medição cobre essa etapa do filtro, sem incluir o carregamento da página inteira.
- O [Prisma](https://cjoaovictor955.github.io/vectrahorizon-updates/labs/seguranca/#comparar) compara filtros, permissões e tempos por etapa. O [Pulso](https://cjoaovictor955.github.io/vectrahorizon-updates/labs/desempenho/) mede a recuperação depois da carga.
- Para consultar o canal manualmente, abra **Configurações → Procurar atualização**.

## Desempenho e tecnologia

[Compare sete navegadores](https://cjoaovictor955.github.io/vectrahorizon-updates/#comparativo) com uma e dez abas em sites leves, vitrines da Apple Brasil e artigos da Wikipédia. A rodada usou a 1.6.2. A tabela distingue a Leitura Rust dos sites completos e inclui os três modos do VectraFlux. Consulte os [dados da rodada](dados/resultados.json) e o [histórico de testes](https://cjoaovictor955.github.io/vectrahorizon-updates/testes.html).

## Experimente com duas fontes de pesquisa

| Para fazer isso | Use este recurso |
| --- | --- |
| Comparar dois textos | Abra os sites em duas abas comuns. Clique com o botão direito na segunda aba e escolha **Dividir tela**. |
| Guardar as fontes | Em **… → Trabalho → Novo projeto**, escolha a janela ou o grupo de abas e dê um nome ao projeto. O navegador guarda os links. Alterações em formulários ficam de fora. |
| Retomar a pesquisa | No painel **Trabalho**, escolha o projeto e clique em **Abrir em espera**. Cada página que faltava na janela só carrega quando você seleciona a aba. |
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

Este é o canal de distribuição do VectraHorizon. Ele reúne os instaladores e o arquivo assinado [`latest.vhu`](https://cjoaovictor955.github.io/vectrahorizon-updates/latest.vhu), que o navegador usa para identificar a versão disponível. O código-fonte fica fora deste repositório.

| Pasta | Conteúdo |
|---|---|
| [versoes/](versoes/) | Instaladores anteriores com tamanho e SHA-256 |
| [labs/](labs/) | [Prisma](labs/seguranca/) e [Pulso](labs/desempenho/) |
| [dados/](dados/) | Séries de testes em JSON e medições em ZIP |
| [assets/](assets/) | Imagens, fontes, estilos e scripts do portal |

O instalador atual e o manifesto assinado ficam na raiz para manter o endereço usado pelo atualizador.

## Licença

O trabalho original do VectraHorizon está disponível sob a [licença MIT](LICENSE). As dependências e os componentes de terceiros mantêm [suas próprias licenças](THIRD-PARTY-NOTICES.txt). O site usa [Manrope sob a SIL OFL](assets/manrope-LICENSE.txt).
