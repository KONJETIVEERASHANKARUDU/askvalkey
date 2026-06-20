import { useState } from 'react';
import { SocketProvider } from './context/SocketContext.jsx';
import Header from './components/Header.jsx';
import StatsBar from './components/StatsBar.jsx';
import CostComparison from './components/CostComparison.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import LiveFeed from './components/LiveFeed.jsx';
import Leaderboard from './components/Leaderboard.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import SqlTranslator from './components/SqlTranslator.jsx';
import QuizMode from './components/QuizMode.jsx';
import UrlShortener from './components/UrlShortener.jsx';
import LivePoll from './components/LivePoll.jsx';
import MessageQueue from './components/MessageQueue.jsx';
import AdClickTracker from './components/AdClickTracker.jsx';
import ConsistentHashing from './components/ConsistentHashing.jsx';
import ChatRoom from './components/ChatRoom.jsx';
import MetricsMonitor from './components/MetricsMonitor.jsx';
import RateLimiterDemo from './components/RateLimiterDemo.jsx';
import DigitalWallet from './components/DigitalWallet.jsx';
import DistributedLock from './components/DistributedLock.jsx';
import StreamsProcessor from './components/StreamsProcessor.jsx';
import HyperLogLog from './components/HyperLogLog.jsx';
import GeoLocator from './components/GeoLocator.jsx';
import AutocompleteSearch from './components/AutocompleteSearch.jsx';
import SessionStore from './components/SessionStore.jsx';
import FeatureFlags from './components/FeatureFlags.jsx';
import JobScheduler from './components/JobScheduler.jsx';
import BitmapAnalytics from './components/BitmapAnalytics.jsx';
import SocialGraph from './components/SocialGraph.jsx';
import ShoppingCart from './components/ShoppingCart.jsx';
import OtpVerifier from './components/OtpVerifier.jsx';
import InventoryManager from './components/InventoryManager.jsx';
import PubSubDemo from './components/PubSubDemo.jsx';
import TimedLeaderboard from './components/TimedLeaderboard.jsx';
import ConsumerGroups from './components/ConsumerGroups.jsx';
import KeyScanner from './components/KeyScanner.jsx';
import BitfieldGame from './components/BitfieldGame.jsx';
import ServerConfig from './components/ServerConfig.jsx';
import ObjectEncodings from './components/ObjectEncodings.jsx';
import TrendingTopics from './components/TrendingTopics.jsx';
import CircuitBreaker from './components/CircuitBreaker.jsx';
import LivePresence from './components/LivePresence.jsx';
import TagSearch from './components/TagSearch.jsx';
import TtlManager from './components/TtlManager.jsx';
import Transactions from './components/Transactions.jsx';
import LuaScripts from './components/LuaScripts.jsx';
import MemoryStats from './components/MemoryStats.jsx';
import RandomSampling from './components/RandomSampling.jsx';
import AtomicOps from './components/AtomicOps.jsx';
import KeyMigration from './components/KeyMigration.jsx';
import AclManager from './components/AclManager.jsx';
import PipelineDemo from './components/PipelineDemo.jsx';
import ClientInfo from './components/ClientInfo.jsx';
import Lolwut from './components/Lolwut.jsx';
import CommandDocs from './components/CommandDocs.jsx';
import BlockingOps from './components/BlockingOps.jsx';
import ListExtended from './components/ListExtended.jsx';
import SetAlgebra from './components/SetAlgebra.jsx';
import ZsetExtended from './components/ZsetExtended.jsx';
import LatencyMonitor from './components/LatencyMonitor.jsx';
import BulkStrings from './components/BulkStrings.jsx';
import ValkeyFunctions from './components/ValkeyFunctions.jsx';
import StreamAdvanced from './components/StreamAdvanced.jsx';
import ObjectIntrospection from './components/ObjectIntrospection.jsx';
import StringRange from './components/StringRange.jsx';
import KeyspaceEvents from './components/KeyspaceEvents.jsx';
import SortDemo from './components/SortDemo.jsx';
import Slowlog from './components/Slowlog.jsx';
import DumpRestore from './components/DumpRestore.jsx';
import CopyDemo from './components/CopyDemo.jsx';
import RandomFields from './components/RandomFields.jsx';
import SetCardinality from './components/SetCardinality.jsx';
import ExpirySuite from './components/ExpirySuite.jsx';
import ReplicationInfo from './components/ReplicationInfo.jsx';
import GeoSearch from './components/GeoSearch.jsx';
import HelloProto from './components/HelloProto.jsx';
import PubsubStats from './components/PubsubStats.jsx';
import ObjectFull from './components/ObjectFull.jsx';
import BitfieldRo from './components/BitfieldRo.jsx';
import XreadPull from './components/XreadPull.jsx';
import WaitSync from './components/WaitSync.jsx';
import ClientControl from './components/ClientControl.jsx';
import CommandInspect from './components/CommandInspect.jsx';
import MultiViewKeys from './components/MultiViewKeys.jsx';

const TABS = [
  { id: 'chat',    label: '💬 Chat' },
  { id: 'quiz',    label: '🎮 Quiz' },
  { id: 'poll',    label: '📊 Poll' },
  { id: 'queue',   label: '📬 Queue' },
  { id: 'url',     label: '🔗 URL' },
  { id: 'adclick', label: '📈 Ads' },
  { id: 'hash',    label: '🔵 Hashing' },
  { id: 'sql',     label: '🔄 SQL' },
  { id: 'admin',   label: '🗄️ Admin' },
  { id: 'chatroom', label: '💭 Chat Rooms' },
  { id: 'metrics',  label: '📉 Metrics' },
  { id: 'ratelimit',label: '🚦 Rate Limit' },
  { id: 'wallet',   label: '💰 Wallet' },
  { id: 'lock',     label: '🔒 D-Lock' },
  { id: 'streams',   label: '🌊 Streams' },
  { id: 'hll',       label: '🎲 HyperLogLog' },
  { id: 'geo',       label: '📍 Geo' },
  { id: 'autocomplete', label: '🔍 Autocomplete' },
  { id: 'session',   label: '🪪 Sessions' },
  { id: 'flags',     label: '🚩 Feat Flags' },
  { id: 'jobs',      label: '⏰ Scheduler' },
  { id: 'bitmap',    label: '🟦 Bitmap' },
  { id: 'social',    label: '👥 Social' },
  { id: 'cart',      label: '🛒 Cart' },
  { id: 'otp',       label: '🔐 OTP' },
  { id: 'inventory', label: '📦 Inventory' },
  { id: 'pubsub',    label: '📡 Pub/Sub' },
  { id: 'timeleader',label: '🏅 Rankings' },
  { id: 'consumer',  label: '⚙️ Consumers' },
  { id: 'scanner',   label: '🔎 Scanner' },
  { id: 'bitfield',  label: '🎮 BITFIELD' },
  { id: 'srvconfig', label: '🖥 Server' },
  { id: 'encoding',  label: '🔬 Encodings' },
  { id: 'trending',  label: '🔥 Trending' },
  { id: 'circuit',   label: '⚡ Circuit' },
  { id: 'presence',  label: '👁 Presence' },
  { id: 'tags',      label: '🏷 Tags' },
  { id: 'ttl',       label: '⏳ TTL' },
  { id: 'tx',        label: '🔀 MULTI/EXEC' },
  { id: 'lua',       label: '📜 Lua' },
  { id: 'memory',    label: '🧠 Memory' },
  { id: 'random',    label: '🎲 Random' },
  { id: 'atomic',    label: '✂️ Atomic' },
  { id: 'migrate',   label: '🔑 Migrate' },
  { id: 'acl',       label: '🔐 ACL' },
  { id: 'pipeline',  label: '⚡ Pipeline' },
  { id: 'client',    label: '👤 Client' },
  { id: 'lolwut',    label: '🤪 LOLWUT' },
  { id: 'cmddocs',   label: '📋 Commands' },
  { id: 'blocking',  label: '⏸ Blocking' },
  { id: 'listext',   label: '📋 List+' },
  { id: 'setalg',    label: '🧮 Set Algebra' },
  { id: 'zsetext',   label: '📐 ZSet+' },
  { id: 'latency',   label: '📡 Latency' },
  { id: 'bulkstr',   label: '🔢 Bulk Str' },
  { id: 'functions', label: '🔀 Functions' },
  { id: 'xadvanced', label: '🌊 Stream+' },
  { id: 'objintro',  label: '📊 Object' },
  { id: 'strrange',  label: '🔤 Str Range' },
  { id: 'ksevents',  label: '🔔 KS Events' },
  { id: 'sortdemo',  label: '↕ SORT' },
  { id: 'slowlog',   label: '🐢 Slowlog' },
  { id: 'dumprest',  label: '📦 Dump' },
  { id: 'copydemo',  label: '📋 COPY' },
  { id: 'rndfields', label: '🎲 Random' },
  { id: 'setcard',   label: '🃏 Set Card' },
  { id: 'expiry',    label: '⏰ Expiry' },
  { id: 'replinfo',   label: '📡 Server Info' },
  { id: 'geosearch',  label: '🌍 GeoSearch' },
  { id: 'helloproto', label: '🤝 HELLO' },
  { id: 'pubsubs',    label: '📊 PubSub Stats' },
  { id: 'objfull',    label: '🔬 Object' },
  { id: 'bfro',       label: '🔢 Bitfield RO' },
  { id: 'xreadpull',  label: '📥 XREAD' },
  { id: 'waitsync',   label: '⏳ WAIT' },
  { id: 'clientctl',  label: '🔌 Client' },
  { id: 'cmdinspect', label: '🔎 Commands' },
  { id: 'multiview',  label: '🗂 Key View' },
];

export default function App() {
  const [tab, setTab] = useState('chat');

  return (
    <SocketProvider>
      <div className="min-h-screen bg-slate-900 flex flex-col" style={{ height: '100vh' }}>
        <Header />
        <StatsBar />

        {/* Tab bar */}
        <div className="flex gap-0.5 px-3 pt-2 border-b border-slate-800 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-sm font-medium rounded-t-lg transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-slate-800 text-white border-t border-x border-slate-700'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'chat' && (
          <>
            <CostComparison />
            <div className="flex flex-1 gap-4 p-4 overflow-hidden min-h-0">
              <div className="flex-[2] min-w-0 overflow-hidden"><ChatPanel /></div>
              <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-xs overflow-hidden">
                <LiveFeed />
                <Leaderboard />
              </div>
            </div>
          </>
        )}

        {tab === 'quiz' && (
          <div className="flex flex-1 gap-4 p-4 overflow-hidden min-h-0">
            <div className="flex-[2] min-w-0 overflow-y-auto"><QuizMode /></div>
            <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-xs overflow-hidden"><LiveFeed /></div>
          </div>
        )}

        {tab === 'poll' && (
          <div className="flex flex-1 gap-4 p-4 overflow-hidden min-h-0">
            <div className="flex-[2] min-w-0 overflow-y-auto"><LivePoll /></div>
            <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-xs overflow-hidden"><LiveFeed /></div>
          </div>
        )}

        {tab === 'queue' && (
          <div className="flex flex-1 gap-4 p-4 overflow-hidden min-h-0">
            <div className="flex-[2] min-w-0 overflow-y-auto"><MessageQueue /></div>
            <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-xs overflow-hidden"><LiveFeed /></div>
          </div>
        )}

        {tab === 'url' && (
          <div className="flex flex-1 gap-4 p-4 overflow-hidden min-h-0">
            <div className="flex-[2] min-w-0 overflow-y-auto"><UrlShortener /></div>
            <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-xs overflow-hidden">
              <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
                <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Valkey Keys Used</div>
                <div className="flex flex-col gap-2 text-xs font-mono">
                  {[
                    ['url:{code}', 'String + TTL', 'Full URL + metadata'],
                    ['url:index', 'Sorted Set', 'Index by creation time'],
                  ].map(([key, type, desc]) => (
                    <div key={key} className="bg-slate-900 rounded p-2">
                      <div className="text-violet-300">{key}</div>
                      <div className="text-emerald-400">{type}</div>
                      <div className="text-slate-500">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'adclick' && (
          <div className="flex flex-1 gap-4 p-4 overflow-hidden min-h-0">
            <div className="flex-[2] min-w-0 overflow-y-auto"><AdClickTracker /></div>
            <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-xs overflow-hidden"><LiveFeed /></div>
          </div>
        )}

        {tab === 'hash' && (
          <div className="flex flex-1 gap-4 p-4 overflow-hidden min-h-0">
            <div className="flex-[2] min-w-0 overflow-y-auto"><ConsistentHashing /></div>
            <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-xs overflow-hidden">
              <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
                <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Why Consistent Hashing?</div>
                <div className="flex flex-col gap-3 text-xs text-slate-300">
                  <div>When a node is added/removed, only <span className="text-violet-300 font-bold">K/n keys</span> are remapped.</div>
                  <div>Virtual nodes improve load balance.</div>
                  <div className="text-slate-500">Valkey Cluster uses <span className="text-violet-300 font-mono">16384 hash slots</span> (CRC16).</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'sql' && (
          <div className="flex flex-1 gap-4 p-4 overflow-hidden min-h-0">
            <div className="flex-[2] min-w-0 overflow-y-auto"><SqlTranslator /></div>
            <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-xs overflow-hidden">
              <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
                <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Data Structures</div>
                {[
                  { ds: 'String', cmd: 'GET / SET / INCR' },
                  { ds: 'Hash', cmd: 'HSET / HGETALL' },
                  { ds: 'List', cmd: 'LPUSH / LRANGE' },
                  { ds: 'Set', cmd: 'SADD / SISMEMBER' },
                  { ds: 'Sorted Set', cmd: 'ZADD / ZREVRANGE' },
                ].map(({ ds, cmd }) => (
                  <div key={ds} className="mb-2 last:mb-0">
                    <div className="text-white text-sm font-semibold">{ds}</div>
                    <div className="text-emerald-400 text-xs font-mono">{cmd}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'admin' && (
          <div className="flex-1 p-4 overflow-hidden min-h-0">
            <AdminPanel />
          </div>
        )}

        {tab === 'chatroom' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <ChatRoom />
          </div>
        )}

        {tab === 'metrics' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <MetricsMonitor />
          </div>
        )}

        {tab === 'ratelimit' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <RateLimiterDemo />
          </div>
        )}

        {tab === 'wallet' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <DigitalWallet />
          </div>
        )}

        {tab === 'lock' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <DistributedLock />
          </div>
        )}

        {tab === 'streams' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <StreamsProcessor />
          </div>
        )}

        {tab === 'hll' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <HyperLogLog />
          </div>
        )}

        {tab === 'geo' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <GeoLocator />
          </div>
        )}

        {tab === 'autocomplete' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <AutocompleteSearch />
          </div>
        )}

        {tab === 'session' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <SessionStore />
          </div>
        )}

        {tab === 'flags' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <FeatureFlags />
          </div>
        )}

        {tab === 'jobs' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <JobScheduler />
          </div>
        )}

        {tab === 'bitmap' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <BitmapAnalytics />
          </div>
        )}

        {tab === 'social' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <SocialGraph />
          </div>
        )}

        {tab === 'cart' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <ShoppingCart />
          </div>
        )}

        {tab === 'otp' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <OtpVerifier />
          </div>
        )}

        {tab === 'inventory' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <InventoryManager />
          </div>
        )}

        {tab === 'pubsub' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <PubSubDemo />
          </div>
        )}

        {tab === 'timeleader' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <TimedLeaderboard />
          </div>
        )}

        {tab === 'consumer' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <ConsumerGroups />
          </div>
        )}

        {tab === 'scanner' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <KeyScanner />
          </div>
        )}

        {tab === 'bitfield' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <BitfieldGame />
          </div>
        )}

        {tab === 'srvconfig' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <ServerConfig />
          </div>
        )}

        {tab === 'encoding' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <ObjectEncodings />
          </div>
        )}

        {tab === 'trending' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <TrendingTopics />
          </div>
        )}

        {tab === 'circuit' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <CircuitBreaker />
          </div>
        )}

        {tab === 'presence' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <LivePresence />
          </div>
        )}

        {tab === 'tags' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <TagSearch />
          </div>
        )}

        {tab === 'ttl' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <TtlManager />
          </div>
        )}

        {tab === 'tx' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <Transactions />
          </div>
        )}

        {tab === 'lua' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <LuaScripts />
          </div>
        )}

        {tab === 'memory' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <MemoryStats />
          </div>
        )}

        {tab === 'random' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <RandomSampling />
          </div>
        )}

        {tab === 'atomic' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <AtomicOps />
          </div>
        )}

        {tab === 'migrate' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <KeyMigration />
          </div>
        )}

        {tab === 'acl' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <AclManager />
          </div>
        )}

        {tab === 'pipeline' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <PipelineDemo />
          </div>
        )}

        {tab === 'client' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <ClientInfo />
          </div>
        )}

        {tab === 'lolwut' && (
          <div className="flex-1 p-4 overflow-y-auto">
            <Lolwut />
          </div>
        )}
        {tab === 'cmddocs' && <div className="flex-1 p-4 overflow-y-auto"><CommandDocs /></div>}
        {tab === 'blocking' && <div className="flex-1 p-4 overflow-y-auto"><BlockingOps /></div>}
        {tab === 'listext' && <div className="flex-1 p-4 overflow-y-auto"><ListExtended /></div>}
        {tab === 'setalg' && <div className="flex-1 p-4 overflow-y-auto"><SetAlgebra /></div>}
        {tab === 'zsetext' && <div className="flex-1 p-4 overflow-y-auto"><ZsetExtended /></div>}
        {tab === 'latency' && <div className="flex-1 p-4 overflow-y-auto"><LatencyMonitor /></div>}
        {tab === 'bulkstr' && <div className="flex-1 p-4 overflow-y-auto"><BulkStrings /></div>}
        {tab === 'functions' && <div className="flex-1 p-4 overflow-y-auto"><ValkeyFunctions /></div>}
        {tab === 'xadvanced' && <div className="flex-1 p-4 overflow-y-auto"><StreamAdvanced /></div>}
        {tab === 'objintro' && <div className="flex-1 p-4 overflow-y-auto"><ObjectIntrospection /></div>}
        {tab === 'strrange' && <div className="flex-1 p-4 overflow-y-auto"><StringRange /></div>}
        {tab === 'ksevents' && <div className="flex-1 p-4 overflow-y-auto"><KeyspaceEvents /></div>}
        {tab === 'sortdemo' && <div className="flex-1 p-4 overflow-y-auto"><SortDemo /></div>}
        {tab === 'slowlog' && <div className="flex-1 p-4 overflow-y-auto"><Slowlog /></div>}
        {tab === 'dumprest' && <div className="flex-1 p-4 overflow-y-auto"><DumpRestore /></div>}
        {tab === 'copydemo' && <div className="flex-1 p-4 overflow-y-auto"><CopyDemo /></div>}
        {tab === 'rndfields' && <div className="flex-1 p-4 overflow-y-auto"><RandomFields /></div>}
        {tab === 'setcard' && <div className="flex-1 p-4 overflow-y-auto"><SetCardinality /></div>}
        {tab === 'expiry' && <div className="flex-1 p-4 overflow-y-auto"><ExpirySuite /></div>}
        {tab === 'replinfo' && <div className="flex-1 p-4 overflow-y-auto"><ReplicationInfo /></div>}
        {tab === 'geosearch' && <div className="flex-1 p-4 overflow-y-auto"><GeoSearch /></div>}
        {tab === 'helloproto' && <div className="flex-1 p-4 overflow-y-auto"><HelloProto /></div>}
        {tab === 'pubsubs' && <div className="flex-1 p-4 overflow-y-auto"><PubsubStats /></div>}
        {tab === 'objfull' && <div className="flex-1 p-4 overflow-y-auto"><ObjectFull /></div>}
        {tab === 'bfro' && <div className="flex-1 p-4 overflow-y-auto"><BitfieldRo /></div>}
        {tab === 'xreadpull' && <div className="flex-1 p-4 overflow-y-auto"><XreadPull /></div>}
        {tab === 'waitsync' && <div className="flex-1 p-4 overflow-y-auto"><WaitSync /></div>}
        {tab === 'clientctl' && <div className="flex-1 p-4 overflow-y-auto"><ClientControl /></div>}
        {tab === 'cmdinspect' && <div className="flex-1 p-4 overflow-y-auto"><CommandInspect /></div>}
        {tab === 'multiview' && <div className="flex-1 p-4 overflow-y-auto"><MultiViewKeys /></div>}
      </div>
    </SocketProvider>
  );
}
