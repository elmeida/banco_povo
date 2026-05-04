import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../utils/api'
import { formatMoney, formatDate, statusBadgeClass } from '../utils/masks'
import PageHeader from '../components/PageHeader'
import { FileText, TrendingUp, Users, Building2, PlusCircle, ArrowRight } from 'lucide-react'

function StatCard({ title, value, sub, icon: Icon, bg, iconColor }) {
  return (
    <div className="card flex items-start gap-4 hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>
        <Icon size={22} className={iconColor} />
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{title}</p>
        <p className="text-2xl font-bold text-slate-800 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard')
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">Carregando...</div>
  )
  if (!data) return (
    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">
      Não foi possível carregar os dados.
    </div>
  )

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Visão geral dos contratos"
        action={
          <Link to="/contratos/novo" className="btn-primary">
            <PlusCircle size={16} /> Novo Contrato
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total de Contratos"
          value={data.totalContratos}
          sub="Todos os registros"
          icon={FileText}
          bg="bg-primary-50 border border-primary-100"
          iconColor="text-primary-700"
        />
        <StatCard
          title="Valor Total Financiado"
          value={`R$ ${formatMoney(data.valorTotalFinanciado)}`}
          sub="Soma dos créditos"
          icon={TrendingUp}
          bg="bg-gold-50 border border-gold-200"
          iconColor="text-gold-600"
        />
        <StatCard
          title="Pessoa Física"
          value={data.contratosPF}
          sub="Contratos PF"
          icon={Users}
          bg="bg-blue-50 border border-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Pessoa Jurídica"
          value={data.contratosPJ}
          sub="Contratos PJ"
          icon={Building2}
          bg="bg-purple-50 border border-purple-100"
          iconColor="text-purple-600"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Contratos recentes */}
        <div className="xl:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-700 text-sm uppercase tracking-wide">
              Contratos Recentes
            </h2>
            <Link
              to="/contratos"
              className="text-xs text-primary-700 font-semibold flex items-center gap-1 hover:underline"
            >
              Ver todos <ArrowRight size={13} />
            </Link>
          </div>
          {data.contratosRecentes.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">Nenhum contrato cadastrado ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Contrato','Contratante','Valor','Status','Data'].map(h => (
                      <th key={h} className="text-left pb-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.contratosRecentes.map(c => (
                    <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="py-2.5">
                        <Link to={`/contratos/${c.id}`} className="font-semibold text-primary-700 hover:underline">
                          {c.numero}
                        </Link>
                      </td>
                      <td className="py-2.5 text-slate-700">
                        {c.nomeCompleto || c.razaoSocial}
                        <span className="ml-1 text-xs text-slate-400">{c.tipoPessoa.codigo}</span>
                      </td>
                      <td className="py-2.5 text-slate-700 font-medium whitespace-nowrap">
                        R$ {formatMoney(c.valorCredito)}
                      </td>
                      <td className="py-2.5">
                        <span className={statusBadgeClass(c.status.codigo)}>{c.status.descricao}</span>
                      </td>
                      <td className="py-2.5 text-slate-500">{formatDate(c.dataContrato)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Por status */}
        <div className="card">
          <h2 className="font-bold text-slate-700 text-sm uppercase tracking-wide mb-4">Por Status</h2>
          <div className="flex flex-col gap-3">
            {data.porStatus.map(s => (
              <div key={s.codigo} className="flex items-center justify-between">
                <span className={statusBadgeClass(s.codigo)}>{s.status}</span>
                <span className="font-bold text-slate-700 text-sm">{s.total}</span>
              </div>
            ))}
            {data.porStatus.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-4">Sem dados</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
