<<<<<<< HEAD
#  Talk World - Aplicativo de Mensagens com Tradução em Tempo Real

Talk World é um aplicativo de mensagens instantâneas multiplataforma, construído com Next.js e Firebase, projetado para quebrar as barreiras do idioma. Ele permite que os usuários se comuniquem de forma transparente com outras pessoas ao redor do mundo, traduzindo automaticamente mensagens de texto e de voz em tempo real.

![Talk World UI Showcase](https://placehold.co/800x400.png)

## Principais Funcionalidades

- **Chat com Tradução em Tempo Real:** Converse com usuários que falam diferentes idiomas. As mensagens são traduzidas instantaneamente para o idioma de preferência do destinatário, com a opção de visualizar o texto original.
- **Tradução de Mensagens de Voz:** Envie uma mensagem de voz no seu idioma, e o destinatário a receberá transcrita, traduzida e sintetizada com uma voz no seu próprio idioma.
- **Chamadas de Voz e Vídeo com Tradução:** Funcionalidade de chamada em tempo real com suporte para tradução de áudio para facilitar a comunicação.
- **Status "World Marketing":** Compartilhe atualizações de status com fotos, vídeos ou textos estilizados que desaparecem após 24 horas. Inclui um feed para visualizar os status dos contatos e a capacidade de interagir com eles.
- **Marketplace com Moderação de Anúncios por IA:** Um espaço onde os usuários podem postar anúncios de produtos. Cada anúncio passa por um fluxo de moderação com IA (usando Genkit) para garantir que esteja em conformidade com as diretrizes da plataforma.
- **Autenticação Segura:** Login seguro e simplificado usando o número de telefone e verificação por código OTP (One-Time Password) através do Firebase Authentication.
- **Perfis de Usuário Personalizáveis:** Os usuários podem configurar seus perfis com nome de exibição, avatar, idioma principal e preferência de gênero de voz para as traduções sintetizadas.

## Tecnologia Utilizada

- **Framework:** [Next.js](https://nextjs.org/) (com App Router)
- **Linguagem:** [TypeScript](https://www.typescriptlang.org/)
- **Backend e Banco de Dados:** [Firebase](https://firebase.google.com/) (Firestore, Firebase Authentication, Firebase Storage)
- **Funcionalidades de IA:** [Genkit](https://firebase.google.com/docs/genkit) para os fluxos de IA (tradução, moderação de conteúdo, text-to-speech).
- **Estilização:** [Tailwind CSS](https://tailwindcss.com/)
- **Componentes UI:** [shadcn/ui](https://ui.shadcn.com/)
- **Ícones:** [Lucide React](https://lucide.dev/)
- **Gerenciamento de Estado:** React Context API e Hooks.
- **Validação de Formulários:** [React Hook Form](https://react-hook-form.com/) com [Zod](https://zod.dev/).

## Primeiros Passos

Para executar o projeto localmente, siga estes passos:

### Pré-requisitos

- Node.js (versão 18 ou superior)
- `pnpm` (ou `npm`/`yarn`)

### Instalação

1.  Clone o repositório:
    ```bash
    git clone <URL_DO_REPOSITORIO>
    cd <NOME_DO_DIRETORIO>
    ```

2.  Instale as dependências:
    ```bash
    pnpm install
    ```

3.  Configure as variáveis de ambiente:
    -   Renomeie o arquivo `.env.local.example` para `.env.local`.
    -   Preencha com as configurações do seu projeto Firebase e as chaves de API necessárias para os modelos de IA.

### Executando o Aplicativo

Para iniciar o servidor de desenvolvimento do Next.js:

```bash
pnpm dev
```

Abra [http://localhost:3000](http://localhost:3000) no seu navegador para ver o aplicativo em funcionamento.
=======
# Talk-World-3.1
>>>>>>> 8ef06a7b653e0e56566988be9a3a81cb4a9b9975
# Talk-World-3.2
