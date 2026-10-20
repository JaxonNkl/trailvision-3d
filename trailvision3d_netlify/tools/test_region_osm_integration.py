"""Optional offline GIS integration tests; install region-preparation-requirements.txt."""
import tempfile
import unittest
import contextlib
import io
import json
from pathlib import Path
from prepare_region_osm import RegionStore, load_pbf
from audit_region_osm import partition_preview, audit


class RegionIntegrationTests(unittest.TestCase):
    def test_native_filter_retains_untagged_geometry_nodes_and_hiking_relation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = root / 'fixture.osm'
            source.write_text('''<osm version="0.6">
              <node id="1" version="1" lon="15" lat="50"/>
              <node id="2" version="1" lon="15.01" lat="50"/>
              <node id="3" version="1" lon="15.02" lat="50"><tag k="natural" v="peak"/></node>
              <way id="10" version="1"><nd ref="1"/><nd ref="2"/><tag k="highway" v="path"/></way>
              <relation id="100" version="1"><member type="way" ref="10" role=""/>
                <tag k="route" v="hiking"/><tag k="colour" v="red"/></relation>
            </osm>''')
            store = RegionStore(root / 'region.sqlite', [14, 49, 18, 52])
            try:
                load_pbf(store, source)
                result = store.build()
                self.assertEqual(result['edges'], 2)
                self.assertEqual(result['way_colours'], 1)
                self.assertEqual(result['nodes'], 3)
            finally:
                store.db.close()
            (root / 'source-manifest.json').write_text(json.dumps({'regionId': 'sudety', 'bbox': [14, 49, 18, 52]}))
            with contextlib.redirect_stdout(io.StringIO()):
                report = audit(root)
            self.assertEqual(report['regionId'], 'sudety')
            self.assertEqual(report['routableNodes'], 2)
            self.assertTrue((root / 'connectivity-audit.json').is_file())

    def test_partition_preserves_edges_and_unique_boundary_targets(self):
        import numpy as np
        coords = np.array([[15., 50.], [15.5, 50.], [15.5, 50.1], [16., 51.]])
        offsets = np.array([0, 1, 3, 4, 4], dtype=np.uint32)
        targets = np.array([1, 0, 2, 1], dtype=np.uint32)
        result = partition_preview(np, coords, targets, offsets, [15, 50, 16, 51])
        self.assertEqual(sum(tile['ownedNodes'] for tile in result['tiles']), 4)
        self.assertEqual(sum(tile['directedEdges'] for tile in result['tiles']), 4)
        self.assertEqual(result['crossCellDirectedEdges'], 2)
        self.assertEqual(sum(tile['boundaryTargetNodes'] for tile in result['tiles']), 2)


if __name__ == '__main__':
    unittest.main()
