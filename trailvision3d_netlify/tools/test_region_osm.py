import tempfile
import unittest
from pathlib import Path
from prepare_region_osm import RegionStore, direction, walkable, validate_snapshots
from download_region_sources import source_name
from audit_region_osm import current_array_budget


class RegionPreparationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.store = RegionStore(Path(self.temp.name) / 'region.sqlite', [14, 49, 18, 52])

    def tearDown(self):
        self.store.db.close()
        self.temp.cleanup()

    def nodes(self, *ids):
        for number in ids:
            self.store.put_node(number, 15 + number / 1000, 50)

    def edges(self):
        self.store.build()
        return set(self.store.db.execute('SELECT a,b FROM edges'))

    def test_only_shared_osm_id_connects_crossings_and_source_seams(self):
        self.nodes(1, 2, 3, 4, 5)
        # Different OSM IDs at identical coordinates are not a junction.
        self.store.put_node(6, 15.002, 50)
        self.store.way(10, 1, {'highway': 'path'}, [1, 2, 3])
        self.store.way(20, 1, {'highway': 'path'}, [4, 6, 5])
        edges = self.edges()
        self.assertNotIn((2, 6), edges)
        self.assertNotIn((6, 2), edges)
        # A repeated node shared between input files keeps the same identity.
        self.store.put_node(2, 15.002, 50)
        self.store.way(30, 1, {'highway': 'path'}, [3, 2, 4])
        self.assertIn((2, 4), self.edges())

    def test_missing_nodes_never_create_straight_connections(self):
        self.nodes(1, 3)
        self.store.way(10, 1, {'highway': 'path'}, [1, 2, 3])
        self.assertEqual(self.edges(), set())

    def test_pedestrian_access_and_direction_overrule_coloured_relations(self):
        self.nodes(1, 2, 3, 4)
        self.store.way(10, 1, {'highway': 'path', 'foot': 'no'}, [1, 2])
        self.store.way(20, 1, {'highway': 'path', 'oneway:foot': '-1'}, [2, 3])
        self.store.way(30, 1, {'highway': 'path', 'oneway': 'yes'}, [3, 4])
        self.store.relation(1, 1, {'route': 'hiking', 'colour': 'red'}, [('w', 10), ('w', 20)])
        edges = self.edges()
        self.assertNotIn((1, 2), edges)
        self.assertNotIn((2, 3), edges)
        self.assertIn((3, 2), edges)
        self.assertIn((3, 4), edges)
        self.assertIn((4, 3), edges)
        self.assertFalse(walkable({'highway': 'path', 'access:conditional': 'no @ winter'}))
        self.assertFalse(walkable({'highway': 'motorway', 'foot': 'yes'}))
        self.assertTrue(walkable({'highway': 'tertiary', 'foot': 'designated'}))
        self.assertTrue(walkable({'highway': 'tertiary'}))
        self.assertFalse(walkable({'highway': 'tertiary', 'motorroad': 'yes'}))
        self.assertFalse(walkable({'highway': 'tertiary', 'foot': 'no'}))
        self.assertTrue(walkable({'highway': 'cycleway', 'foot': 'designated'}))
        self.assertFalse(walkable({'highway': 'cycleway'}))
        self.assertFalse(walkable({'highway': 'path', 'oneway:foot:conditional': 'yes @ winter'}))
        self.assertIsNone(direction({'oneway:foot': 'unknown'}))

    def test_restricted_node_is_not_crossed(self):
        self.nodes(1, 2, 3)
        self.store.tagged_node(2, 1, {'access': 'private'})
        self.store.way(10, 1, {'highway': 'path'}, [1, 2, 3])
        self.assertEqual(self.edges(), set())
        self.store.tagged_node(2, 2, {'access': 'private', 'foot': 'yes'})
        self.assertEqual(len(self.edges()), 4)

    def test_latest_way_version_wins_and_rebuild_removes_closed_edges(self):
        self.nodes(1, 2)
        self.store.way(10, 2, {'highway': 'path'}, [1, 2])
        self.store.way(10, 1, {'highway': 'path', 'foot': 'no'}, [1, 2])
        self.assertEqual(len(self.edges()), 2)
        self.store.way(10, 3, {'highway': 'path', 'foot': 'no'}, [1, 2])
        self.assertEqual(self.edges(), set())
        with self.assertRaisesRegex(ValueError, 'Conflicting coordinates'):
            self.store.put_node(2, 15.003, 50)
        stamp = '2026-10-18T20:25:06Z'
        self.assertEqual(validate_snapshots([stamp, stamp]), stamp)
        for values in ([], [None], [stamp, None], [stamp, '2026-10-17T20:25:06Z']):
            with self.assertRaisesRegex(ValueError, 'same known'):
                validate_snapshots(values)
        self.assertEqual(source_name('https://download.geofabrik.de/europe/poland/opolskie-latest.osm.pbf'), 'opolskie-latest.osm.pbf')
        for url in ('http://download.geofabrik.de/a.osm.pbf', 'https://other.example/a.osm.pbf', 'https://download.geofabrik.de/a.osm.pbf?token=bad'):
            with self.assertRaises(ValueError):
                source_name(url)

    def test_nested_colour_relations_survive_and_cycles_terminate(self):
        self.nodes(1, 2)
        self.store.way(10, 1, {'highway': 'path'}, [1, 2])
        self.store.relation(1, 1, {'route': 'hiking', 'colour': 'green'}, [('r', 2)])
        self.store.relation(2, 1, {'route': 'hiking'}, [('w', 10), ('r', 1)])
        counts = self.store.build()
        self.assertIn((10, 'green', 1), set(self.store.db.execute('SELECT * FROM way_colours')))
        self.assertGreater(counts['unresolvedRelations'], 0)
        arrays, exceeded = current_array_budget(588693, 1221088)
        self.assertEqual(exceeded, [])
        self.assertEqual(arrays['coordinatesEncoded'], 588693 * 8)
        self.assertIn('derivedLengths', current_array_budget(100, 25 * 1024 ** 2 // 8)[1])
        self.assertEqual(current_array_budget(10, 10, 65536)[0]['offsetsEncoded'], 44)


if __name__ == '__main__':
    unittest.main()
