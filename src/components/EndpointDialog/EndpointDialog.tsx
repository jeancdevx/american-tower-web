import { Activity, Check, Copy, Server, Terminal } from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { buildAwsCliCommand } from '@/helpers/features.helpers'
import {
  type EndpointConfig,
  pingInferenceEndpoint
} from '@/helpers/inference.helpers'

interface EndpointDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: EndpointConfig
  onChange: (next: EndpointConfig) => void
  currentPayload: unknown
}

export default function EndpointDialog({
  open,
  onOpenChange,
  config,
  onChange,
  currentPayload
}: EndpointDialogProps) {
  const [pinging, setPinging] = React.useState(false)
  const [pingResult, setPingResult] = React.useState<{
    ok: boolean
    detail: string
  } | null>(null)
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)

  const jsonPretty = React.useMemo(
    () => JSON.stringify(currentPayload, null, 2),
    [currentPayload]
  )
  const awsCli = React.useMemo(
    () => buildAwsCliCommand(currentPayload, config.sagemakerEndpointName),
    [currentPayload, config.sagemakerEndpointName]
  )

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      toast.success(`${label} copiado`)
      setTimeout(() => setCopiedKey(null), 1800)
    } catch {
      toast.error('No se pudo copiar al portapapeles')
    }
  }

  const handlePing = async () => {
    setPinging(true)
    setPingResult(null)

    const res = await pingInferenceEndpoint(config.endpointUrl, config.apiKey)

    setPingResult(res)
    setPinging(false)

    if (res.ok) {
      toast.success('Servicio disponible')
    } else {
      toast.error('No se obtuvo respuesta del servicio')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-2xl'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <Server className='size-4 text-[#a78bfa]' />
            <span>Conexión del servicio de inferencia</span>
          </DialogTitle>
          <DialogDescription>
            Configura el endpoint HTTP de inferencia o inspecciona la carga JSON
            compatible con SageMaker.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue='connection' className='mt-2'>
          <TabsList className='w-full justify-start'>
            <TabsTrigger value='connection'>Endpoint</TabsTrigger>
            <TabsTrigger value='payload'>Payload JSON</TabsTrigger>
            <TabsTrigger value='cli'>AWS CLI</TabsTrigger>
          </TabsList>

          <TabsContent value='connection' className='space-y-5 pt-3'>
            <div className='flex items-center justify-between rounded-lg border border-white/10 bg-[#07080d] p-4'>
              <div className='space-y-1'>
                <Label className='text-sm text-white'>
                  Usar endpoint remoto
                </Label>
                <p className='text-xs text-muted-foreground'>
                  Envía las variables por HTTP POST al servicio configurado.
                </p>
              </div>
              <Switch
                checked={config.mode === 'remote'}
                onCheckedChange={checked =>
                  onChange({ ...config, mode: checked ? 'remote' : 'local' })
                }
              />
            </div>

            <div className='space-y-4'>
              <div className='space-y-2'>
                <Label htmlFor='endpoint-url'>URL de inferencia (POST)</Label>
                <div className='flex gap-2'>
                  <Input
                    id='endpoint-url'
                    value={config.endpointUrl}
                    onChange={e =>
                      onChange({ ...config, endpointUrl: e.target.value })
                    }
                    placeholder='https://api.ejemplo.com/invocations'
                    className='h-9'
                  />
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-9 shrink-0'
                    onClick={handlePing}
                    disabled={pinging}
                  >
                    <Activity className='size-3.5' />
                    {pinging ? 'Probando...' : 'Probar'}
                  </Button>
                </div>
                {pingResult && (
                  <div
                    className={`font-mono-tech rounded-md border px-3 py-2 text-[11px] ${
                      pingResult.ok
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    }`}
                  >
                    {pingResult.detail}
                  </div>
                )}
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div className='space-y-2'>
                  <Label htmlFor='api-key'>API Key (opcional)</Label>
                  <Input
                    id='api-key'
                    type='password'
                    value={config.apiKey}
                    onChange={e =>
                      onChange({ ...config, apiKey: e.target.value })
                    }
                    placeholder='x-api-key'
                    className='h-9'
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='sm-name'>Endpoint SageMaker</Label>
                  <Input
                    id='sm-name'
                    value={config.sagemakerEndpointName}
                    onChange={e =>
                      onChange({
                        ...config,
                        sagemakerEndpointName: e.target.value
                      })
                    }
                    className='h-9'
                  />
                </div>
              </div>

              <div className='flex items-center justify-between rounded-lg border border-white/10 bg-[#07080d] p-3.5'>
                <div className='space-y-0.5'>
                  <Label className='text-xs text-white'>
                    Guardar predicciones en destino analítico
                  </Label>
                  <p className='text-[11px] text-muted-foreground'>
                    Incluye <code>persist_to_gold: true</code> en la solicitud.
                  </p>
                </div>
                <Switch
                  checked={config.persistToGold}
                  onCheckedChange={checked =>
                    onChange({ ...config, persistToGold: checked })
                  }
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value='payload' className='space-y-3 pt-3'>
            <div className='flex items-center justify-between'>
              <Badge variant='pixel'>POST /invocations</Badge>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => handleCopy(jsonPretty, 'json', 'Payload JSON')}
              >
                {copiedKey === 'json' ? (
                  <Check className='size-3.5' />
                ) : (
                  <Copy className='size-3.5' />
                )}
                Copiar JSON
              </Button>
            </div>
            <ScrollArea className='h-72 rounded-lg border border-white/10 bg-[#050508] p-4'>
              <pre className='font-mono-tech text-[11px] leading-relaxed text-[#c5c9d4]'>
                {jsonPretty}
              </pre>
            </ScrollArea>
          </TabsContent>

          <TabsContent value='cli' className='space-y-3 pt-3'>
            <div className='flex items-center justify-between'>
              <span className='font-mono-tech inline-flex items-center gap-2 text-xs text-muted-foreground'>
                <Terminal className='size-3.5 text-[#60a5fa]' />
                Invocación directa AWS CLI
              </span>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => handleCopy(awsCli, 'cli', 'Comando AWS CLI')}
              >
                {copiedKey === 'cli' ? (
                  <Check className='size-3.5' />
                ) : (
                  <Copy className='size-3.5' />
                )}
                Copiar comando
              </Button>
            </div>
            <ScrollArea className='h-56 rounded-lg border border-white/10 bg-[#050508] p-4'>
              <pre className='font-mono-tech text-[11px] leading-relaxed break-all whitespace-pre-wrap text-[#a5b4fc]'>
                {awsCli}
              </pre>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
