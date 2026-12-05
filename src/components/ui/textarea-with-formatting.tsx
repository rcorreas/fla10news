'use client';
import * as React from 'react';
import { useRef } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Bold, Italic, Underline, CornerDownRight, ImageIcon, Highlighter, Minus, Heading3, Link2, Upload, LayoutList } from 'lucide-react';
import { RelatedArticleInserter } from './related-article-inserter';
import { ImageUploadModal } from './image-upload-modal';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface TextareaWithFormattingProps extends React.ComponentProps<typeof Textarea> {}

export const TextareaWithFormatting = React.forwardRef<HTMLTextAreaElement, TextareaWithFormattingProps>(
  (props, forwardedRef) => {
    const internalRef = useRef<HTMLTextAreaElement>(null);
    const textareaRef = (forwardedRef as any) || internalRef;
    const [uploadModalOpen, setUploadModalOpen] = React.useState(false);
    const [cardModalOpen, setCardModalOpen] = React.useState(false);
    const [cardUploadOpen, setCardUploadOpen] = React.useState(false);
    const [cardImgUrl, setCardImgUrl] = React.useState('');
    const [cardTitle, setCardTitle] = React.useState('');
    const [cardBody, setCardBody] = React.useState('');

    const escapeHtml = (value: string) =>
      value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const handleInsertCard = () => {
      const cleanUrl = cardImgUrl.trim();
      const cleanTitle = cardTitle.trim();
      const cleanBody = cardBody.trim();
      if (!cleanUrl || !cleanTitle || !cleanBody) return;

      const bodyHtml = escapeHtml(cleanBody).replace(/\n+/g, '<br/>');
      const cardHtml = `<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;padding:20px 0;border-bottom:1px solid rgba(255,255,255,0.12);"><img src="${escapeHtml(cleanUrl)}" alt="${escapeHtml(cleanTitle)}" style="width:150px;height:150px;min-width:150px;object-fit:cover;border-radius:12px;flex-shrink:0;margin:0;" /><div style="flex:1;min-width:220px;"><h3 style="font-size:1.15rem;font-weight:700;margin:0 0 6px 0;line-height:1.3;">${escapeHtml(cleanTitle)}</h3><p style="margin:0;line-height:1.6;">${bodyHtml}</p></div></div>`;

      insertText(`\n\n${cardHtml}\n\n`);
      setCardImgUrl('');
      setCardTitle('');
      setCardBody('');
      setCardModalOpen(false);
    };

    const insertText = (before: string, after: string = '') => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = textarea.value;

      const selectedText = text.substring(start, end);
      const newText = text.substring(0, start) + before + selectedText + after + text.substring(end);
      
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
      nativeInputValueSetter?.call(textarea, newText);
      
      const event = new Event('input', { bubbles: true });
      textarea.dispatchEvent(event);

      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + before.length + selectedText.length, start + before.length + selectedText.length);
      }, 0);
    };

    const insertInMiddle = (htmlToInsert: string) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const text = textarea.value;
      if (!text || text.length === 0) {
        insertText(htmlToInsert);
        return;
      }

      const mid = Math.floor(text.length / 2);
      
      // Tenta encontrar uma quebra de linha após a metade do texto
      let insertIndex = text.indexOf('\n\n', mid);
      if (insertIndex === -1) insertIndex = text.indexOf('<br><br>', mid);
      if (insertIndex === -1) insertIndex = text.indexOf('\n', mid);
      if (insertIndex === -1) insertIndex = text.indexOf('<br>', mid);
      
      // Se não achou depois da metade, tenta antes
      if (insertIndex === -1) insertIndex = text.lastIndexOf('\n\n', mid);
      if (insertIndex === -1) insertIndex = text.lastIndexOf('<br><br>', mid);
      if (insertIndex === -1) insertIndex = text.lastIndexOf('\n', mid);
      
      if (insertIndex === -1) {
        insertIndex = mid;
      } else {
        // Avança o índice para depois da quebra de linha
        if (text.startsWith('\n\n', insertIndex)) insertIndex += 2;
        else if (text.startsWith('<br><br>', insertIndex)) insertIndex += 8;
        else if (text.startsWith('\n', insertIndex)) insertIndex += 1;
        else if (text.startsWith('<br>', insertIndex)) insertIndex += 4;
      }

      const newText = text.substring(0, insertIndex) + '\n\n' + htmlToInsert + '\n\n' + text.substring(insertIndex);
      
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
      nativeInputValueSetter?.call(textarea, newText);
      
      const event = new Event('input', { bubbles: true });
      textarea.dispatchEvent(event);
    };

    return (
      <div className="space-y-2 w-full relative">
        <div className="flex flex-wrap items-center gap-1 mb-2 p-1 border rounded-md bg-muted/40 w-fit">
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => insertText('<b>', '</b>')}
              title="Negrito"
              className="h-8 w-8 p-0"
          >
            <Bold className="h-4 w-4" />
          </Button>
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => insertText('<h3>', '</h3>')}
              title="Subtítulo"
              className="h-8 w-8 p-0"
          >
            <Heading3 className="h-4 w-4" />
          </Button>
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => insertText('<i>', '</i>')}
              title="Itálico"
              className="h-8 w-8 p-0"
          >
            <Italic className="h-4 w-4" />
          </Button>
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => insertText('<u>', '</u>')}
              title="Sublinhado"
              className="h-8 w-8 p-0"
          >
            <Underline className="h-4 w-4" />
          </Button>
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => {
                const url = prompt("Digite a URL do link:");
                if (url) {
                  insertText(`<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 underline font-semibold hover:text-blue-800 dark:hover:text-blue-300">`, '</a>');
                }
              }}
              title="Inserir Link"
              className="h-8 w-8 p-0"
          >
            <Link2 className="h-4 w-4" />
          </Button>
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => insertText('<div class="bg-blue-50 border border-blue-200 dark:bg-blue-950 dark:border-blue-900 p-4 rounded-lg my-4">', '</div>')}
              title="Box de Destaque"
              className="h-8 w-8 p-0"
          >
            <Highlighter className="h-4 w-4" />
          </Button>
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => insertText('<hr class="my-8 border-t border-muted-foreground/30" />')}
              title="Linha Horizontal"
              className="h-8 w-8 p-0"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <div className="w-px h-4 bg-border mx-1" />
          <RelatedArticleInserter onInsert={insertInMiddle} />
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => insertText('<br><br>')}
              title="Quebra de Linha Dupla"
              className="h-8 flex gap-1 px-2"
          >
            <CornerDownRight className="h-4 w-4" />
            <span className="text-xs">Parágrafo</span>
          </Button>
          <div className="w-px h-4 bg-border mx-1" />
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => insertText('\n\n[video]\n\n')}
              title="Inserir Vídeo do YouTube"
              className="h-8 flex gap-1 px-2"
          >
            <span className="font-bold text-xs">YT</span>
            <span className="text-xs">Vídeo</span>
          </Button>
          <div className="w-px h-4 bg-border mx-1" />
          <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setUploadModalOpen(true)}
              title="Subir Foto do Computador/Celular (arrastar ou procurar)"
              className="h-8 flex gap-1 px-2 text-primary font-semibold"
          >
            <Upload className="h-4 w-4" />
            <span className="text-xs">Subir Foto</span>
          </Button>
          <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={() => {
                const url = prompt("Digite a URL da imagem:");
                if (url) {
                  const credit = prompt("Créditos da imagem (ou deixe em branco):");
                  if (credit && credit.trim() !== '') {
                    insertText(`[img credit="${credit.trim()}"]${url}[/img]`);
                  } else {
                    insertText(`[img]${url}[/img]`);
                  }
                }
              }}
              title="Inserir Imagem por Link"
              className="h-8 flex gap-1 px-2"
          >
            <ImageIcon className="h-4 w-4" />
            <span className="text-xs">Link Foto</span>
          </Button>
          <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCardModalOpen(true)}
              title="Inserir Card Horizontal (Foto à esquerda + Título e Texto à direita)"
              className="h-8 flex gap-1 px-2"
          >
            <LayoutList className="h-4 w-4" />
            <span className="text-xs">Card Foto+Texto</span>
          </Button>
        </div>
        <Textarea ref={textareaRef} {...props} />
        <ImageUploadModal
          open={uploadModalOpen}
          onOpenChange={setUploadModalOpen}
          folder="materias"
          withCredit={true}
          title="Inserir Foto no Corpo da Matéria"
          onUploaded={(result, credit) => {
            if (credit && credit.trim() !== '') {
              insertText(`\n\n[img credit="${credit.trim()}"]${result.url}[/img]\n\n`);
            } else {
              insertText(`\n\n[img]${result.url}[/img]\n\n`);
            }
          }}
        />
        <Dialog open={cardModalOpen} onOpenChange={setCardModalOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Inserir Card Foto + Texto</DialogTitle>
              <DialogDescription>
                Cria um bloco com foto quadrada (150×150px) à esquerda e título + texto à direita.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="card-img-url">Foto do Card</Label>
                <div className="flex gap-2">
                  <Input
                    id="card-img-url"
                    type="url"
                    placeholder="https://... ou clique em Subir Foto"
                    value={cardImgUrl}
                    onChange={(e) => setCardImgUrl(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCardUploadOpen(true)}
                    className="shrink-0 gap-1.5"
                  >
                    <Upload className="h-4 w-4" />
                    Subir Foto
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="card-title">Título do Bloco</Label>
                <Input
                  id="card-title"
                  placeholder="Ex: 2019 — A formação da espinha dorsal"
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="card-body">Texto do Bloco</Label>
                <Textarea
                  id="card-body"
                  rows={4}
                  placeholder="Escreva o texto que aparecerá ao lado da foto..."
                  value={cardBody}
                  onChange={(e) => setCardBody(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCardModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleInsertCard}
                disabled={!cardImgUrl.trim() || !cardTitle.trim() || !cardBody.trim()}
              >
                Inserir na Matéria
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <ImageUploadModal
          open={cardUploadOpen}
          onOpenChange={setCardUploadOpen}
          folder="materias"
          withCredit={false}
          title="Subir Foto para o Card"
          onUploaded={(result) => {
            setCardImgUrl(result.url);
          }}
        />
      </div>
    );
  }
);
TextareaWithFormatting.displayName = 'TextareaWithFormatting';
