import { mount } from './host'
import { Provider, registry } from './fluent'

mount('fluent', registry, Provider)
